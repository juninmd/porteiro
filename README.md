<div align="center">

<img src="src-tauri/icons/128x128.png" width="96" alt="Ícone do Porteiro: uma porta com fechadura" />

# Porteiro

**Os sites que distraem ficam fechados no computador inteiro até alguém digitar a senha. Cada tentativa fica registrada.**

[![Validate](https://github.com/juninmd/porteiro/actions/workflows/validate.yml/badge.svg)](https://github.com/juninmd/porteiro/actions/workflows/validate.yml)

<img src="docs/painel-bloqueado.png" width="760" alt="Painel do Porteiro com Instagram, Facebook, Twitter e mais dois sites fora do ar e o campo de senha para liberar" />

<sub>Telas da interface real com dados de demonstração (<code>scripts/demo-mock.js</code>).</sub>

</div>

App para Windows 10 e 11, feito com Tauri 2 (Rust), React 19 e Tailwind v4.

## O que ele faz

- **Bloqueia no sistema, não no navegador.** Usa três camadas do Windows ao mesmo tempo: firewall, arquivo `hosts` e políticas dos navegadores. Também encerra os aplicativos que você listar.
- **Libera por tempo contado.** A senha ou o Windows Hello abre os sites pelo tempo escolhido; depois o bloqueio volta sozinho. Bloquear antes da hora não pede senha.
- **Registra quem tentou.** Cada tentativa, certa ou errada, guarda uma foto da webcam e uma captura da tela neste PC. Senhas erradas em sequência aumentam a espera.
- **Refaz o que for desfeito.** A cada 5 segundos ele confere as camadas. Se alguém mexeu em uma, ela volta e o registro mostra "Violação detectada".
- **Avisa no Telegram, se você quiser.** O bot manda o aviso com a foto da webcam. Nenhum comando do bot libera o acesso.

> [!IMPORTANT]
> O Porteiro fotografa quem usa o computador. Avise as outras pessoas da casa ou do trabalho antes de instalar.

## Telas

| Liberado, com o tempo contando | Registro das tentativas |
|---|---|
| ![Painel liberado com contagem de 12:42 e o botão Bloquear agora](docs/painel-liberado.png) | ![Registro com liberação, senha incorreta e violação, com miniaturas](docs/registro.png) |
| **Sites e aplicativos bloqueados** | **Alertas no Telegram** |
| ![Lista de serviços e sites com interruptores](docs/sites.png) | ![Aba Telegram com um chat pareado e os tipos de alerta](docs/telegram.png) |

As fotos do registro são desenhos de demonstração. Veja também o [primeiro uso](docs/primeiro-uso.png).

## Instalação

Ainda não há instalador pronto para baixar: as [releases](https://github.com/juninmd/porteiro/releases) trazem só o código. Para gerar o seu, em um Windows com WebView2, [Bun](https://bun.sh) e o Rust estável:

```bash
bun install --frozen-lockfile
bun run tauri build    # instalador NSIS em src-tauri/target/release/bundle/nsis/
```

O app instalado pede administrador (`src-tauri/windows-app.manifest`), porque grava no `hosts`, no registro e no firewall. Na primeira abertura você escolhe a senha; não existe senha padrão.

Para remover, use **Ajustes** para desativar a proteção e sair antes de desinstalar. Isso retira a tarefa de reinício e desfaz as camadas.

## Desenvolvimento

```bash
bun run tauri dev      # build de debug, não pede administrador
bun run lint           # Biome
bun run typecheck      # tsc --noEmit
bun test               # testes do frontend
bun run build          # tsc e Vite, gera dist/
cd src-tauri && cargo test --lib
```

Os testes Rust usam dependências do Windows, então rode-os em um Windows. Nunca rode `cargo test --release`.

Para refazer as telas deste README, abra a interface em um navegador (`bun run dev`) com `scripts/demo-mock.js` injetado antes de a página carregar.

## Telegram

Na aba **Telegram**, crie um bot com o BotFather, cole o token em *Token do bot* e envie ao bot o código de 6 dígitos que o Porteiro mostra na tela para parear o chat. Chats pareados recebem os alertas e podem usar `/status`, `/bloquear` e `/ajuda`; não existe comando que desbloqueie.

## Dados no disco

Tudo fica em `%ProgramData%\Porteiro`: `config.json`, `state.json`, `events.jsonl` (registro de eventos), `shots/` (fotos dos eventos), `ips.json` (IPs resolvidos para o firewall) e `telegram.json` (token do bot, só neste PC).

Apenas em builds de debug, `PORTEIRO_DATA_DIR`, `PORTEIRO_HOSTS_FILE` e `PORTEIRO_TELEGRAM_API` redirecionam a pasta de dados, o arquivo `hosts` e a API do Telegram para uma execução isolada (sandbox). O build de release ignora essas variáveis.

## Conferir as camadas

`scripts/verify-enforcement.ps1` só lê e mostra se cada camada (hosts, resolvedor do sistema, políticas dos navegadores, firewall) está `PRESENT` ou `ABSENT`, além da tarefa de reinício e do processo. Rode com o Porteiro bloqueado e de novo liberado; as camadas devem passar a `ABSENT`:

```powershell
powershell -NoProfile -File scripts\verify-enforcement.ps1
```

## Como funciona por dentro

Ao bloquear, as camadas entram nesta ordem: firewall, que resolve os domínios em IPs antes de o `hosts` cortar a resolução; depois `hosts`; depois as políticas dos navegadores. Ao liberar, a ordem é inversa.

- `src/`: interface React. `api.ts` é o único arquivo que chama `invoke`; `types.ts` espelha o JSON do Rust (snake_case).
- `src-tauri/src/core.rs`: máquina de estados (janela de liberação, autorização, bloqueio progressivo). `enforce.rs`: tick de 5 s, detecção de violação e aplicação das camadas.
- `hosts.rs`, `policy.rs`/`policy_reg.rs`, `firewall.rs`: as camadas do sistema operacional. `layers.rs` define o trait `Layer` e injeta as dependências para os testes rodarem com fakes.
- `capture.rs` e `evidence.rs`: capturam tela e webcam em uma thread de trabalho e gravam o evento depois. `session.rs` acompanha bloqueio/desbloqueio do Windows; `watchdog.rs` registra a tarefa de reinício.
- `core_telegram.rs` e `telegram/`: alertas, pareamento, bot e fila de entrega (`outbox`). O poller só aceita chats pareados e não tem comando que desbloqueie.
- `commands.rs` e `app.rs`: comandos Tauri, bandeja, instância única e os loops de fundo.

Mais detalhes e as regras que não podem regredir estão em [AGENTS.md](AGENTS.md); links de referência em [REFERENCES.md](REFERENCES.md).
