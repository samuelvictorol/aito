export const helpIndex = {
  heading: 'Guias da Aito IA',
  description: 'Aprenda a analisar arquivos com modelos GPT, criar vídeos a partir de texto e montar peças para redes sociais com as cores da sua marca.',
}

export const helpTopics = [
  {
    id: 'chat', label: 'Chat Aito IA', icon: 'mdi-message-text-outline', route: '/chat',
    heading: 'Como analisar arquivos e criar imagens no Chat Aito IA',
    intro: 'Anexe um PDF, uma imagem ou um vídeo, escolha um modelo GPT e diga o que deseja obter. Você pode pedir um resumo, comparar documentos ou criar uma imagem a partir da conversa.',
    screenshot: '/aitoia-help/chat.png', alt: 'Tela real do Chat Aito IA com modelos, conversas e campo de mensagem.',
    steps: [
      { title: 'Escolha o modelo', text: 'Abra o seletor no topo. Confira o modelo disponível e ajuste o esforço de raciocínio quando essa opção aparecer.', area: 'top' },
      { title: 'Dê contexto à tarefa', text: 'Explique o objetivo, o público e o resultado esperado. Anexe os arquivos necessários pelo botão de adicionar.', area: 'bottom' },
      { title: 'Refine e organize', text: 'Leia o resultado e peça ajustes na mesma conversa. Use o menu lateral para retomar conversas e projetos.', area: 'left' },
    ],
    sections: [
      { title: 'Primeira conversa', icon: 'mdi-comment-plus-outline', text: 'Comece com uma tarefa concreta. Diga o que precisa, para quem, com qual tom e em qual formato. É possível enviar prompts de até 20.000 caracteres.', tips: ['Exemplo: “Transforme estas anotações em um e-mail de proposta com três opções de título.”', 'Continue a conversa para corrigir um detalhe sem repetir todo o pedido.'] },
      { title: 'Imagens, documentos e vídeos', icon: 'mdi-paperclip', text: 'Use os anexos para analisar imagens, PDFs, textos, código e vídeos compatíveis. Vídeos são preparados para análise do conteúdo visual; o chat não substitui uma revisão quadro a quadro.', tips: ['O seletor informa os formatos e limites aceitos. Para arquivos maiores, envie apenas o trecho relevante.', 'Peça algo específico: localizar uma informação no PDF, resumir um vídeo ou comparar duas imagens.'] },
      { title: 'Como analisar um Reel do Instagram?', icon: 'mdi-instagram', text: 'Anexe o vídeo ao chat e peça uma análise dos primeiros segundos, da sequência das cenas e da chamada para ação. Se tiver apenas o link de um Reel público, use Baixar um Reel e confira a prévia e o custo da conversão.', tips: ['Experimente perguntar “Qual imagem ou frase abre o vídeo? O que o espectador descobre na cena seguinte?”', 'Para avaliar retenção ou alcance, traga também as métricas do perfil. O vídeo sozinho mostra o conteúdo que foi publicado.'] },
      { title: 'Escolher o modelo e o esforço', icon: 'mdi-creation-outline', text: 'O seletor mostra os modelos liberados para o seu acesso. O padrão do Chat é GPT-6.2 Astra quando disponível. Para tarefas simples, um modelo menor pode ser suficiente; para análise e planejamento, experimente um modelo com mais raciocínio.', tips: ['Aumentar o esforço pode melhorar tarefas complexas, mas também altera tempo e consumo.', 'Modelos antigos aparecem quando continuam disponíveis na integração. A disponibilidade real é a do seletor.'] },
      { title: 'Criar imagens e continuar no estúdio', icon: 'mdi-image-edit-outline', text: 'Peça uma imagem pelo chat ou abra o Estúdio de Marketing para controlar formato, referências e elementos da marca. Para clipes e montagem, use o Estúdio de Vídeo.', tips: ['Inclua composição, iluminação, proporção e o que deve permanecer igual.', 'Quando a tarefa exigir outro modo, use os atalhos de Chat, Vídeo e Marketing no topo.'] },
      { title: 'Conversas e projetos', icon: 'mdi-folder-outline', text: 'O menu lateral reúne seu trabalho e os acessos da conta. Dê nomes claros às conversas e mantenha tarefas relacionadas juntas para recuperar o contexto.', tips: ['Histórico neste dispositivo por até 7 dias.', 'Antes de trocar de dispositivo, confira se o trabalho importante foi salvo na conta ou exportado.', 'O que depende do armazenamento local do navegador deve ser exportado para transportar.'] },
    ],
  },
  {
    id: 'video', label: 'Estúdio de Vídeo', icon: 'mdi-movie-open-play-outline', route: '/estudio-de-video',
    heading: 'Como criar e refazer vídeos com IA',
    intro: 'No Estúdio de Vídeo da Aito, você pode descrever uma cena ou refazer trechos de um vídeo existente. Escolha o modelo Higgsfield, consulte o custo em AitoTokens e reúna os clipes no Vídeo Master.',
    screenshot: '/aitoia-help/video.png', alt: 'Tela real do Estúdio de Vídeo Aito IA com modelos, ferramentas e área de geração.',
    steps: [
      { title: 'Comece pela sua ideia', text: 'O Estúdio abre em Criar por texto. Escolha um modelo e descreva o que acontece na primeira cena.', area: 'top' },
      { title: 'Prepare e gere as cenas', text: 'Selecione a ferramenta, escolha um modelo compatível, descreva a cena e confira a geração. Também é possível enviar cenas prontas.', area: 'center' },
      { title: 'Monte o vídeo master', text: 'Adicione os resultados à montagem, organize a sequência, ajuste transições e locução e exporte o vídeo final.', area: 'bottom' },
    ],
    sections: [
      { title: 'Criar por texto, editar e usar referências', icon: 'mdi-text-box-edit-outline', text: 'Criar por texto começa com sua descrição. Editar vídeo-base usa um clipe existente. Remix com referência combina materiais compatíveis. As opções de duração, resolução, imagem, áudio e vídeo mudam conforme o modelo.', tips: ['Monte o prompt com: personagem ou produto → ação → cenário → câmera → luz → estilo.', 'Para preservar identidade, reutilize a mesma imagem de personagem e descreva o que não deve mudar.'] },
      { title: 'Cenas e vídeo master: qual a diferença?', icon: 'mdi-filmstrip', text: 'Cena é um trecho independente, gerado ou enviado por você. Vídeo master é a montagem final que reúne esses trechos. Uma cena gerada só entra na montagem ao usar Adicionar ao vídeo master.', tips: ['Gere primeiro um trecho curto para validar o visual e a voz.', 'Organize as cenas na ordem da história. Remover uma cena da montagem não significa que toda a origem será apagada. Use a ação de exclusão correspondente para remover o item desejado.'] },
      { title: 'Roteiro master e instruções por cena', icon: 'mdi-script-text-outline', text: 'O roteiro master define a visão geral: objetivo, público, duração, estilo e elementos que precisam permanecer consistentes. As instruções por cena detalham ação, câmera e fala de cada trecho.', tips: ['Exemplo master: “Vídeo de 30 s, visual claro, um único produto, seis cenas curtas e CTA final.”', 'Exemplo de cena: “Close no produto sobre uma bancada, luz suave à esquerda, câmera se aproxima lentamente.”', 'Prompts longos são aceitos até 20.000 caracteres; instruções claras e sem contradições costumam ser mais úteis.'] },
      { title: 'Refazer vídeo, do arquivo às cenas refeitas', icon: 'mdi-movie-edit-outline', text: 'Envie o vídeo-base, confirme a preparação e divida em trechos de 3, 5, 10, 15, 20 ou 30 segundos. O último trecho preserva o tempo restante. Confira as cenas de origem, defina as mudanças e gere os trechos refeitos.', tips: ['Use o contexto master para mudanças comuns e o campo de cada cena para exceções.', 'Reutilize personagens e cenários cadastrados. Confira cada cena antes de adicioná-la à montagem.', 'Se a duração de uma cena não for aceita por um modelo, ajuste o modelo ou o trecho nas opções apresentadas.'] },
      { title: 'Transições e continuação', icon: 'mdi-transition', text: 'Uma transição conecta o fim de um trecho ao início do próximo. A continuação prolonga uma ação a partir do quadro final. Escolha o modelo e as referências que aparecem como compatíveis.', tips: ['Evite mudanças de luz, direção e enquadramento sem intenção entre os dois lados.', 'Descreva o movimento da câmera e o que deve transformar, em vez de pedir apenas “uma transição bonita”.'] },
      { title: 'Como aumentar a resolução de um vídeo com IA?', icon: 'mdi-arrow-expand-all', text: 'Em Upscale Video, anexe um clipe ou escolha uma cena do projeto. Selecione o modelo de restauração e uma resolução disponível. Consulte o custo em AitoTokens e confirme para gerar uma nova cena.', tips: ['Compare a prévia com o original, principalmente em rostos, letras e detalhes do produto.', 'Adicione a versão escolhida ao Vídeo Master para incluí-la na montagem final.'] },
      { title: 'Locução, vozes e trilha', icon: 'mdi-microphone-outline', text: 'Na aba Locução, ouça as amostras de voz e escolha uma opção antes de gerar. Escreva o texto com pontuação que ajude o ritmo. Use os controles de áudio disponíveis na montagem para equilibrar voz e trilha.', tips: ['Para português, escreva em português e indique naturalidade, tom e velocidade no campo de direção quando disponível.', 'Prefira frases curtas. Ouça o resultado antes de renderizar a montagem completa.', 'Áudio nativo de um modelo de vídeo e locução separada são recursos diferentes. Confira qual atende à sua cena.'] },
      { title: 'Vídeo por código: motion e templates', icon: 'mdi-code-braces', text: 'Escolha HyperFrames ou um template Lemu/Opuscar, ajuste os textos, o formato, a duração, as cores e as animações e renderize uma cena. É uma alternativa para títulos animados, apresentações e motion gráfico.', tips: ['Use imagem ou GIF como elemento visual quando o template oferecer esse controle.', 'Renderizar o template e pedir melhorias ou imagens com IA são ações diferentes. As ações de IA usam a cobrança indicada pela plataforma.', 'Depois de renderizar, baixe o MP4 ou adicione a cena ao vídeo master.'] },
      { title: 'Componentes e organização do projeto', icon: 'mdi-shape-outline', text: 'Cadastre personagens, cenários, imagens, GIFs e vozes nos componentes compatíveis. Selecione os itens relevantes para reutilizar referências entre cenas sem reenviar tudo.', tips: ['Nomeie com clareza: “personagem principal”, “logo claro”, “produto frente”.', 'Clique na imagem de referência para conferir os detalhes antes de usar.', 'Salve ou exporte o projeto para continuar o trabalho conforme as opções do estúdio.'] },
      { title: 'Fila, falhas e exportação', icon: 'mdi-progress-clock', text: 'Acompanhe a situação na janela Gerações. Cada conta pode manter até três gerações simultâneas na fila; o limite global do provedor é administrado pela Aito. Confira os resultados e a situação do débito ou estorno nessa janela.', tips: ['Aguarde a conclusão antes de repetir uma geração que ainda está em processamento.', 'Se a geração falhar, o sistema registra a falha e o estorno automático correspondente.', 'Antes de exportar o master, confira ordem, proporção, duração e áudio das cenas.'] },
    ],
  },
  {
    id: 'marketing', label: 'Estúdio de Marketing', icon: 'mdi-image-multiple-outline', route: '/aitoia-marketing-studio',
    heading: 'Como criar posts, stories e capas de Reels com IA',
    intro: 'No Estúdio de Marketing da Aito, escolha onde a imagem vai aparecer, anexe o logo e aplique a paleta da marca. Confira a prévia da peça e baixe o resultado em PNG.',
    screenshot: '/aitoia-help/marketing.png', alt: 'Tela real do Estúdio de Marketing Aito IA com formatos, prompt, referências e prévia.',
    steps: [
      { title: 'Defina o formato', text: 'Escolha feed, feed vertical, Story, capa de Reels ou banner. O tamanho final aparece na prévia.', area: 'top' },
      { title: 'Monte o briefing', text: 'Descreva a peça, anexe referências e escolha os componentes da marca. Inclua o texto que deve aparecer na imagem.', area: 'center' },
      { title: 'Confira, gere e baixe', text: 'Revise o pedido e o valor apresentado, gere a imagem e abra a prévia. Você pode baixar em PNG e salvar o projeto.', area: 'bottom' },
    ],
    sections: [
      { title: 'Escolher formato e finalidade', icon: 'mdi-aspect-ratio', text: 'Os formatos incluem feed quadrado (1080 × 1080), feed vertical (1080 × 1350), Story e capa de Reels (1080 × 1920) e banner (1920 × 1080). Escolha pelo local de publicação antes de gerar.', tips: ['Mantenha títulos e elementos importantes afastados das bordas.', 'Uma capa de Reels é uma imagem de capa; o vídeo é produzido no Estúdio de Vídeo.'] },
      { title: 'Escrever um briefing que ajude a IA', icon: 'mdi-pencil-outline', text: 'Diga qual é o produto, quem verá o anúncio, a mensagem principal, a identidade visual e a ação esperada. O campo aceita até 20.000 caracteres.', tips: ['Exemplo: “Story de uma cafeteria, fundo claro, foto do café em destaque, título ‘Seu intervalo favorito’, espaço para o preço, sem texto adicional.”', 'Se houver texto obrigatório, escreva exatamente como ele deve aparecer e revise após gerar.'] },
      { title: 'Referências, paleta e componentes', icon: 'mdi-palette-outline', text: 'Envie referências para orientar o resultado e guarde logos, imagens e textos reutilizáveis no kit. A paleta ajuda a manter cores consistentes; o estúdio mostra a quantidade de componentes e referências permitida.', tips: ['Selecione apenas os componentes relevantes para a peça atual.', 'A prévia permite conferir a imagem escolhida antes da geração.', 'Componentes armazenados somente neste navegador precisam ser exportados para levar a outra instalação.'] },
      { title: 'Gerar, comparar e exportar', icon: 'mdi-download-outline', text: 'Confira o pedido antes de confirmar. A imagem gerada aparece na prévia, com o formato escolhido. Baixe em PNG e use o projeto para continuar ou gerar variações mantendo as referências.', tips: ['Revise textos, proporções do produto e detalhes do logotipo antes de publicar.', 'Ao pedir uma variação, especifique o que muda e o que deve permanecer.'] },
    ],
  },
]

export const helpModelFamilies = [
  { name: 'Astra', task: 'Análise, planejamento e tarefas que pedem mais raciocínio.', tip: 'Comece pelo GPT-6.2 Astra disponível no Chat. Para uma tarefa simples, experimente uma opção menor.' },
  { name: 'Sol', task: 'Conversas e produção de texto ou código no dia a dia.', tip: 'Descreva o formato esperado e refine a resposta na mesma conversa.' },
  { name: 'Terra', task: 'Análise de conteúdo e tarefas com referências visuais, conforme o modelo.', tip: 'Anexe a imagem e indique o ponto que você quer analisar.' },
  { name: 'Luna', task: 'Pedidos objetivos e tarefas menores.', tip: 'Dê uma instrução direta e confira se o resultado atende à complexidade do trabalho.' },
]

export const helpFaq = [
  { question: 'Preciso entrar para explorar?', answer: 'Você pode conhecer a interface, os modelos e as referências sem entrar. Para usar saldo, gerar conteúdo e guardar trabalho na conta, entre ou crie seu acesso.' },
  { question: 'Como saber o custo?', answer: 'O saldo é acompanhado em AitoTokens. As ferramentas exibem as informações de cobrança ou confirmação correspondentes antes da geração. O consumo depende da tarefa, do modelo e das opções selecionadas.' },
  { question: 'Qual a diferença entre projeto, componente, cena e master?', answer: 'Projeto organiza o trabalho. Componente é uma referência reutilizável, como personagem, logo ou voz. Cena é um trecho de vídeo. Vídeo master é a sequência final que reúne as cenas e o áudio.' },
  { question: 'Posso trocar o tema?', answer: 'Sim. Abra o menu lateral e use o controle de tema claro ou escuro. Quando você está conectado, a preferência é salva na conta para os dispositivos compatíveis.' },
  { question: 'A referência garante um vídeo idêntico?', answer: 'Não. Uma referência orienta a criação. Modelo, prompt, duração e materiais usados influenciam o resultado. Para consistência, mantenha as mesmas referências e valide um trecho curto antes de produzir o restante.' },
  { question: 'A geração falhou. Devo enviar de novo?', answer: 'Primeiro abra Gerações para conferir o estado do pedido e do estorno. Uma geração ainda em processamento não deve ser reenviada só porque está demorando. Registre o identificador do pedido se precisar de ajuda.' },
]
