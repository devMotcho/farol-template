# Plano: passar o design para o Figma

Estado: **por aprovar**. Nada disto está construído.

## Objetivo

Uma ferramenta nossa que leva o Farol, ou qualquer projeto feito a partir dele, para o Figma, sem custos. O resultado tem de ser editável: textos, cores ligadas a variáveis, auto layout e componentes, não uma imagem.

**Fica de fora:** trazer alterações do Figma para o código, converter sites de terceiros e reproduzir animações.

## Como funciona

1. **Extrator:** corre no navegador, sobre o site local. Lê cada componente e página e gera `farol.figma.json`.
2. **Plugin:** corre no Figma. Lê esse ficheiro e cria variáveis, componentes e ecrãs.

O plugin não acede à rede (`allowedDomains: ["none"]`). O design só vai para o ficheiro Figma escolhido por si.

## O que é possível no plano gratuito

| Assunto | O que se sabe | Consequência |
|---|---|---|
| Rascunhos | [Ilimitados](https://help.figma.com/hc/en-us/articles/13838684089751-Starter-plan-overview) | Um rascunho por projeto |
| Auto layout e componentes | [Incluídos](https://help.figma.com/hc/en-us/articles/360040328273) | O essencial funciona |
| Modos de variáveis (claro, escuro, temas) | [Só nos planos pagos e de educação](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables) | O plugin troca os valores das variáveis; ver "Temas" |
| Bibliotecas partilhadas entre ficheiros | [Não incluídas](https://help.figma.com/hc/en-us/articles/13838684089751-Starter-plan-overview) | Componentes e ecrãs ficam no mesmo ficheiro |
| Páginas por ficheiro | Uma fonte não oficial indica 3; por confirmar | Usamos só 3 |
| Criar e testar plugins | [Exige a aplicação Figma para computador](https://developers.figma.com/docs/plugins/plugin-quickstart-guide/) | Tem de ser instalada |
| Usar o plugin sem o publicar | Importa-se pelo manifesto; não encontrei restrição de plano | Confirmar na fase 0 |

## O que cada parte se torna

| No código | No Figma |
|---|---|
| Cores, raios e espaços do tema | Variáveis |
| `display: flex` | Auto layout |
| `display: grid` | Auto layout em grelha; posição fixa se não for equivalente |
| Texto | Texto editável, com a letra e o tamanho certos |
| Ícones e ilustrações SVG | Vetores editáveis |
| Componentes visuais | Componentes, com variantes onde existirem |
| Páginas | Ecrãs a 375 e 1280 px |
| Esbatimento, revelação e passagem de página | Nota escrita ao lado do ecrã |

O ficheiro terá três páginas: **Fundações**, **Componentes** e **Ecrãs**.

## Decisões técnicas

### Ligar cada cor à variável certa

O navegador devolve a cor final, não o nome da variável. Duas variáveis podem ter a mesma cor, por isso comparar valores daria ligações erradas.

O extrator muda uma variável de cada vez para uma cor de teste e vê o que mudou:

- ficou igual à cor de teste: liga à variável;
- mudou, mas ficou diferente: é uma cor derivada, vai com valor fixo e aparece no relatório.

Os SVG usam o mesmo método.

### Temas

São 3 temas em claro e escuro: 6 conjuntos de valores.

- **Plano gratuito:** um comando "Aplicar tema" substitui os valores das variáveis e todo o ficheiro muda.
- **Plano pago:** o plugin cria os 6 modos. Se o Figma recusar, usa a solução gratuita.

### Componentes

Um ficheiro de receitas diz, por componente, o seletor, as variantes e os estados. Mudar de negócio implica rever só esse ficheiro.

### Atualizar sem estragar

Cada camada criada guarda a sua origem. Ao repetir, o plugin atualiza as que criou e não apaga camadas suas. Alterações feitas à mão numa camada gerada são substituídas; o plugin avisa antes.

### Tipo de letra

Usa a Avenir Next, que vem com o macOS. Se faltar, o plugin avisa e usa Inter, em vez de falhar.

## Fases

Cada fase só começa quando a anterior cumpre o critério.

| Fase | O que se faz | Está pronta quando |
|---|---|---|
| 0. Prova | Plugin mínimo: variáveis, um botão e um cartão de serviço | Abre na sua conta gratuita e mudar uma variável muda os dois |
| 1. Fundações | 6 conjuntos de cores, raios, texto e ícones; comando "Aplicar tema" | Os 6 temas têm os mesmos valores que o site |
| 2. Componentes simples | Botão, campo, etiqueta, aviso, cartões e semelhantes, com variantes | Texto mais longo empurra o conteúdo sem partir |
| 3. Componentes compostos | Navegação, sidebar, painéis, carrosséis, filtros e assistente | Usam instâncias dos simples, não cópias |
| 4. Ecrãs | Início, Pesquisar, Detalhe, Guardados e Apoio, em 2 larguras | 10 ecrãs, comparados com o site |
| 5. Repetir | Atualização, relatório e guia de utilização | Segunda execução sem duplicados e teste com outra marca |

## Como se verifica

- **Automático:** testes ao extrator (cores, medidas, nomes) e ao formato do JSON.
- **Visual:** captura do site e exportação do Figma, lado a lado. Tolerância de 2 px na posição dos blocos; o texto pode variar ligeiramente.
- **Relatório:** lista o que ficou com valor fixo ou aproximado. Nada é simplificado em silêncio.

## Riscos

| Risco | O que fazemos |
|---|---|
| O plano gratuito recusar algo que não encontrei | A fase 0 testa isso antes do resto |
| Grelhas e posições absolutas não terem equivalente | Posição fixa e registo no relatório |
| Quebras de linha diferentes | Largura fixa nos blocos de texto |
| O design mudar durante o trabalho | Corrigir primeiro o que as auditorias apontarem |

## Ficheiros

```text
figma/
  extrator/      lê o site e gera o JSON
  plugin/        manifest.json, code.js, ui.html
  receitas.js    componentes, variantes e estados
  README.md      como usar
```

Tudo em JavaScript simples, sem compilação, como o resto do projeto.

## Ordem e o que é preciso de si

1. Aprovar este plano.
2. Instalar a aplicação Figma e entrar com a sua conta.
3. Fazer a fase 0, que não depende das auditorias.
4. Corrigir o que as auditorias apontarem e só depois avançar para a fase 1.
