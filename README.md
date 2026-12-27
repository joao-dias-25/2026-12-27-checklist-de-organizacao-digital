# Checklist de organização digital

Uma lista para organizar arquivos e contas, acompanhar o progresso e programar lembretes recorrentes.

## Executar localmente

```bash
python3 -m http.server 4173
```

Acesse `http://localhost:4173`.

## Utilização

Crie categorias e itens, marque os itens concluídos e acompanhe o progresso.
Os dados ficam guardados no armazenamento local do navegador, neste dispositivo;
limpar os dados do navegador remove-os.

Os lembretes podem ser editados e repetidos semanalmente, mensalmente,
trimestralmente ou a cada número personalizado de dias. Ao concluir um lembrete,
a próxima data avança um intervalo a partir da data anterior. No fim do mês,
usa-se o último dia disponível e retoma-se o dia original quando possível.
Os lembretes são apresentados apenas na aplicação: não enviam notificações
nem funcionam como alarmes quando a página está fechada.

## Testes

```bash
node --test tests/*.test.js
```
