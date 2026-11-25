<#
  Atalhos do ambiente SERCO (Docker, compose de homologação).

  Uso no terminal do VS Code, na raiz do projeto:
    .\serco subir        cria e sobe banco, API e PWA (primeira vez ou depois de parar)
    .\serco atualizar    reconstrói API e PWA com o código atual e recria os containers
    .\serco banco        aplica migrations pendentes e garante o gestor inicial
    .\serco demo         carrega a usina de demonstração (só numa instalação sem usina)
    .\serco zerar-banco  apaga o banco e volta ao primeiro acesso, sem dados
    .\serco parar        para os containers (os dados do banco ficam guardados)
    .\serco status       mostra os containers e os endereços
    .\serco logs         acompanha o log da API (Ctrl+C para sair)
#>

param(
    [Parameter(Position = 0)]
    [ValidateSet('subir', 'atualizar', 'banco', 'demo', 'zerar-banco', 'parar', 'status', 'logs', 'ajuda')]
    [string]$Comando = 'ajuda'
)

$ErrorActionPreference = 'Stop'
# O script mora em scripts\; os comandos rodam na raiz do projeto.
Set-Location -Path (Split-Path -Parent $PSScriptRoot)

$Compose = @('compose', '-f', 'docker-compose.homologacao.yml')

function Escrever([string]$Texto, [string]$Cor = 'Cyan') { Write-Host $Texto -ForegroundColor $Cor }

function Compose([string[]]$Argumentos) {
    # O compose escreve o progresso no stderr; quem decide sucesso ou falha é o
    # código de saída, não o stderr (no PowerShell 5.1 ele viraria erro fatal).
    $ErrorActionPreference = 'Continue'
    & docker.exe @Compose @Argumentos 2>&1 | ForEach-Object { Write-Host $_ }
    if ($LASTEXITCODE -ne 0) { throw "Falhou: docker $($Compose + $Argumentos -join ' ')" }
}

function Garantir-Docker {
    & docker.exe info *> $null
    if ($LASTEXITCODE -ne 0) {
        throw 'O Docker não está respondendo. Abra o Docker Desktop e tente de novo.'
    }
}

# A homologação exige JWT_SEGREDO. Se o .env não tiver, gera um aleatório (local, fora do git).
function Garantir-Env {
    if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
    $temSegredo = Select-String -Path '.env' -Pattern '^JWT_SEGREDO=.+' -Quiet
    if (-not $temSegredo) {
        $bytes = New-Object byte[] 32
        [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        $segredo = -join ($bytes | ForEach-Object { $_.ToString('x2') })
        Add-Content -Path '.env' -Encoding utf8 -Value "`nJWT_SEGREDO=$segredo"
        Escrever 'Segredo do JWT gerado no .env.' 'DarkGray'
    }

    # Gestor inicial: sem e-mail no .env, usa o do exemplo; sem senha (ou com a
    # do exemplo), gera uma provisória. A troca é obrigatória no primeiro acesso.
    if (-not (Ler-Env 'SERCO_GESTOR_EMAIL')) {
        Add-Content -Path '.env' -Encoding utf8 -Value 'SERCO_GESTOR_EMAIL=gestor@suausina.com.br'
    }
    $senha = Ler-Env 'SERCO_GESTOR_SENHA'
    if (-not $senha -or $senha -eq 'troque-esta-senha') {
        $alfabeto = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
        $bytes = New-Object byte[] 12
        [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        $nova = -join ($bytes | ForEach-Object { $alfabeto[$_ % $alfabeto.Length] })
        $linhas = @(Get-Content '.env' | Where-Object { $_ -notmatch '^SERCO_GESTOR_SENHA=' })
        $linhas += "SERCO_GESTOR_SENHA=$nova"
        # Sem BOM: no PowerShell 5.1 o -Encoding utf8 grava BOM, e o compose
        # leria a primeira chave do .env com um caractere invisível na frente.
        $semBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllLines((Join-Path (Get-Location) '.env'), [string[]]$linhas, $semBom)
        Escrever 'Senha provisória do gestor inicial gerada no .env.' 'DarkGray'
    }
}

function Ler-Env([string]$Chave) {
    if (-not (Test-Path '.env')) { return $null }
    $linha = Select-String -Path '.env' -Pattern "^$Chave=(.*)$" | Select-Object -Last 1
    if ($linha) { return $linha.Matches[0].Groups[1].Value.Trim() }
    return $null
}

function Mostrar-PrimeiroAcesso {
    Escrever ''
    Escrever 'Primeiro acesso (só vale enquanto o banco não tem usuários além dele):' 'Yellow'
    Write-Host "  E-mail           $(Ler-Env 'SERCO_GESTOR_EMAIL')"
    Write-Host "  Senha provisória $(Ler-Env 'SERCO_GESTOR_SENHA')"
    Write-Host '  No primeiro login: troca de senha, cadastro da usina e escolha dos resíduos.'
}

function Aguardar-Api {
    Escrever 'Aguardando a API ficar pronta...' 'DarkGray'
    for ($i = 0; $i -lt 60; $i++) {
        try {
            $r = Invoke-RestMethod -Uri 'http://localhost:8000/api/v1/saude' -TimeoutSec 2
            if ($r.status -eq 'operacional') { return }
        } catch { }
        Start-Sleep -Seconds 2
    }
    throw 'A API não respondeu em 2 minutos. Veja o log com: .\serco logs'
}

function Preparar-Banco {
    # As migrations e o gestor inicial já rodam ao subir a API; repetir aqui é
    # seguro e cobre o caso de a API estar no ar há tempo e uma migration nova
    # ter chegado. Não cadastra usina: isso é do gestor, no primeiro acesso.
    Compose @('exec', '-T', 'api', 'alembic', 'upgrade', 'head')
    Compose @('exec', '-T', 'api', 'python', '-m', 'scripts.garantir_gestor_inicial')
}

function Mostrar-Enderecos {
    Escrever ''
    Escrever 'SERCO no ar:' 'Green'
    Write-Host '  App (PWA)        http://localhost:8080'
    Write-Host '  API (docs)       http://localhost:8000/docs'
    Write-Host '  Banco (DBeaver)  localhost:5432  banco/usuário/senha: compostagem'
}

switch ($Comando) {
    'subir' {
        Garantir-Docker; Garantir-Env
        Escrever 'Subindo banco, API e PWA (o primeiro build leva alguns minutos)...'
        Compose @('up', '-d', '--build')
        Aguardar-Api
        Preparar-Banco
        Mostrar-Enderecos
        Mostrar-PrimeiroAcesso
    }
    'atualizar' {
        Garantir-Docker; Garantir-Env
        Escrever 'Reconstruindo API e PWA com o código atual e recriando os containers...'
        # Só API e PWA: o banco e os dados continuam como estão.
        Compose @('up', '-d', '--build', '--force-recreate', 'api', 'web')
        Aguardar-Api
        Mostrar-Enderecos
        Escrever 'Se o navegador mostrar a versão antiga, toque em "Atualizar" no aviso ou use Ctrl+Shift+R.' 'DarkGray'
    }
    'banco' {
        Garantir-Docker
        Escrever 'Aplicando migrations e garantindo o gestor inicial...'
        Preparar-Banco
    }
    'demo' {
        Garantir-Docker
        Escrever 'Carregando a usina de demonstração (gestor, operador e três leiras)...'
        Compose @('exec', '-T', 'api', 'python', '-m', 'scripts.seed_demo')
    }
    'zerar-banco' {
        Garantir-Docker; Garantir-Env
        Escrever 'Isto APAGA todos os dados do banco (usina, leiras, aferições, usuários, laudos auditados).' 'Yellow'
        $resposta = Read-Host 'Digite SIM para confirmar'
        if ($resposta -ne 'SIM') { Escrever 'Cancelado. Nada foi apagado.' 'DarkGray'; break }
        Compose @('down', '-v')
        Compose @('up', '-d')
        Aguardar-Api
        Preparar-Banco
        Mostrar-Enderecos
        Mostrar-PrimeiroAcesso
        Escrever 'Para a apresentação com dados prontos, rode depois: .\serco demo' 'DarkGray'
    }
    'parar' {
        Compose @('stop')
        Escrever 'Containers parados. Os dados do banco continuam guardados; volte com .\serco subir' 'Green'
    }
    'status' {
        Compose @('ps')
        Mostrar-Enderecos
    }
    'logs' {
        Compose @('logs', '-f', '--tail', '100', 'api')
    }
    default {
        Escrever 'Comandos:'
        Write-Host '  .\serco subir        cria e sobe banco, API e PWA'
        Write-Host '  .\serco atualizar    reconstrói e recria API e PWA com o código atual'
        Write-Host '  .\serco banco        aplica migrations e garante o gestor inicial'
        Write-Host '  .\serco demo         carrega a usina de demonstração (instalação sem usina)'
        Write-Host '  .\serco zerar-banco  apaga o banco e volta ao primeiro acesso (pede confirmação)'
        Write-Host '  .\serco parar        para tudo, mantendo os dados'
        Write-Host '  .\serco status       containers e endereços'
        Write-Host '  .\serco logs         log da API ao vivo'
    }
}
