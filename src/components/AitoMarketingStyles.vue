<script setup>
import { nextTick, ref } from 'vue'
import { copyToClipboard, useQuasar } from 'quasar'
import RevealImage from './RevealImage.vue'

const styles = [
  {
    id: 'gta-vi', label: 'GTA VI · Vice City',
    prompt: 'Recrie a imagem de referência como um fotograma de gameplay ultrarrealista de GTA VI. Preserve o sujeito, a pose e os acessórios. Situe a cena em uma rua de Vice City ao entardecer, com fachadas art déco em tons pastel, palmeiras, luz de néon e reflexos no asfalto úmido. Use luz dourada de recorte e materiais que reajam à iluminação do ambiente. Deixe o enquadramento livre de texto e interface de jogo.',
  },
  {
    id: 'lego', label: 'Peças de LEGO',
    prompt: 'Reconstrua o sujeito da imagem de referência como uma escultura feita de peças de LEGO. Preserve a silhueta, a pose, as cores e os acessórios. Modele inclusive os pequenos detalhes com blocos, placas e peças curvas. Mostre os pinos, as juntas e os reflexos suaves do plástico. Fotografe a montagem em um fundo de estúdio simples.',
  },
  {
    id: 'animacao', label: 'Animação Disney/Pixar',
    prompt: 'Transforme o sujeito da imagem de referência em um personagem de animação 3D no estilo Disney/Pixar. Preserve suas cores, a pose e os acessórios. Trabalhe com formas arredondadas, expressão acolhedora, detalhes táteis e uma silhueta fácil de reconhecer. Use luz suave de estúdio e um fundo claro para destacar o personagem.',
  },
  {
    id: 'retrato', label: 'Retrato dramático',
    prompt: 'Produza um retrato editorial do sujeito da imagem de referência com lente de 85 mm em f/2.8. Preserve a pose, as texturas e os acessórios. Use um softbox a 45° como luz principal, preenchimento negativo do lado oposto e luz de recorte quente sobre o contorno. Mantenha o plano de foco nos olhos ou no detalhe principal, com fundo cinza suave.',
  },
  {
    id: 'playstation', label: '3D retrô · PS1/PS2',
    prompt: 'Converta o sujeito da imagem de referência em um modelo 3D dos primeiros jogos de PlayStation. Construa a silhueta com poucos polígonos e faces triangulares aparentes. Preserve pose, paleta e acessórios em texturas pequenas e pixeladas, com sombras simples e bordas levemente serrilhadas. Use um fundo discreto para evidenciar a geometria.',
  },
  {
    id: 'anos-70', label: 'Filme dos anos 70',
    prompt: 'Reinterprete a imagem como uma fotografia colorida dos anos 1970, feita em filme de 35 mm. Preserve o sujeito e o enquadramento. Use luz lateral de janela, tons âmbar, pretos desbotados e granulação orgânica. Acrescente um leve vazamento de luz na borda e marcas sutis de uma cópia impressa guardada por décadas.',
  },
  {
    id: 'desenho', label: 'Desenho à mão',
    prompt: 'Redesenhe a imagem de referência à mão, com lápis de cor e grafite sobre papel creme de textura visível. Preserve as proporções, a pose, as cores e os acessórios do sujeito. Construa o volume com hachuras de direções variadas, traços soltos no contorno e pequenas áreas de papel aparente.',
  },
  {
    id: 'caricatura', label: 'Caricatura exagerada',
    prompt: 'Faça uma caricatura propositalmente feia e exagerada do sujeito da imagem de referência, mantendo seus traços mais reconhecíveis e seus acessórios. Aumente de forma cômica a característica mais marcante e crie assimetrias expressivas. Use linhas de nanquim imperfeitas, manchas de aquarela e papel de tom quente.',
  },
  {
    id: 'minecraft', label: 'Blocos de Minecraft',
    prompt: 'Recrie o sujeito da imagem de referência como um personagem de Minecraft. Construa corpo, cabeça e acessórios com cubos e prismas de arestas retas. Represente os detalhes com uma grade de pixels bem definida e poucos tons por face. Preserve a pose e as cores predominantes, com luz suave e uma sombra curta no chão.',
  },
]

const $q = useQuasar()
const expanded = ref(false)
const copied = ref('')
const manualPrompt = ref('')
const manualInput = ref(null)

async function copyStyle(style) {
  manualPrompt.value = ''
  try {
    await copyToClipboard(style.prompt)
    copied.value = style.id
    $q.notify({ message: 'Prompt copiado. Cole em “Descreva a imagem”.', type: 'positive', position: 'top' })
  } catch {
    copied.value = ''
    manualPrompt.value = style.prompt
    await nextTick()
    manualInput.value?.focus()
    manualInput.value?.select()
  }
}
</script>

<template>
  <details class="style-guide" @toggle="expanded = $event.currentTarget.open">
    <summary>
      <q-icon name="mdi-image-multiple-outline" size="24px" aria-hidden="true" />
      <span>Referências de estilo</span>
      <q-icon class="style-guide__chevron" name="mdi-chevron-down" size="22px" aria-hidden="true" />
    </summary>
    <div v-if="expanded" class="style-guide__body">
      <p>Escolha um estilo para copiar o prompt. Cole em “Descreva a imagem” e anexe a foto que deseja transformar.</p>
      <ul class="style-guide__grid">
        <li>
          <figure class="style-guide__original">
            <RevealImage src="/marketing-estilos/original.webp" alt="Foto original de um gato laranja com óculos escuros sobre fundo claro" width="512" height="512" />
            <figcaption>Imagem original</figcaption>
          </figure>
        </li>
        <li v-for="style in styles" :key="style.id">
          <button type="button" class="style-guide__card" :aria-label="`Copiar prompt do estilo ${style.label}`" @click="copyStyle(style)">
            <RevealImage :src="`/marketing-estilos/${style.id}.webp`" :alt="`Gato com óculos no estilo ${style.label}`" width="512" height="512" />
            <span>{{ style.label }} <q-icon :name="copied === style.id ? 'mdi-check' : 'mdi-content-copy'" size="17px" aria-hidden="true" /></span>
          </button>
        </li>
      </ul>
      <a class="style-guide__source" href="https://www.rockstargames.com/VI/an-extended-look" target="_blank" rel="noopener noreferrer">
        Referência de gameplay de GTA VI na Rockstar Games <q-icon name="mdi-open-in-new" size="14px" aria-hidden="true" />
      </a>
      <label v-if="manualPrompt" class="style-guide__manual">
        Copie o texto selecionado para usar no estúdio.
        <textarea ref="manualInput" :value="manualPrompt" readonly rows="4" @focus="$event.target.select()" />
      </label>
    </div>
  </details>
</template>

<style scoped>
.style-guide { margin-block-start: 1rem; overflow: hidden; color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 14px; }
.style-guide summary { display: flex; align-items: center; gap: .65rem; min-height: 56px; padding: .9rem clamp(14px, 2.3vw, 22px); list-style: none; font-size: 1rem; font-weight: 730; cursor: pointer; }
.style-guide summary::-webkit-details-marker { display: none; }
.style-guide summary .q-icon { color: var(--aito-ai-accent); }
.style-guide__chevron { margin-inline-start: auto; }
.style-guide[open] .style-guide__chevron { transform: rotate(180deg); }
.style-guide summary:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -4px; border-radius: 14px; }
.style-guide__body { padding: 0 clamp(14px, 2.3vw, 22px) clamp(14px, 2.3vw, 22px); }
.style-guide__body > p { margin: 0 0 1rem; color: var(--aito-ai-muted); line-height: 1.55; }
.style-guide__grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: clamp(8px, 1.4vw, 16px); margin: 0; padding: 0; list-style: none; }
.style-guide__original, .style-guide__card { width: 100%; height: 100%; display: flex; flex-direction: column; overflow: hidden; margin: 0; padding: 0; border: 1px solid var(--aito-ai-line); border-radius: 10px; color: var(--aito-ai-text); background: var(--aito-ai-panel); text-align: left; font: inherit; }
.style-guide__card { cursor: pointer; }
.style-guide__card:hover, .style-guide__card:focus-visible { border-color: var(--aito-ai-accent); }
.style-guide__card:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.style-guide__grid img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; }
.style-guide__card > span, .style-guide__original figcaption { display: flex; flex: 1; min-height: 44px; align-items: center; justify-content: space-between; gap: 4px; padding: .5rem .65rem; font-size: .82rem; line-height: 1.3; font-weight: 650; }
.style-guide__card .q-icon { flex-shrink: 0; color: var(--aito-ai-accent); }
.style-guide__original figcaption { color: var(--aito-ai-muted); background: var(--aito-ai-bg); }
.style-guide__source { display: inline-flex; align-items: center; gap: .3rem; min-height: 44px; margin-top: .4rem; color: var(--aito-ai-accent); font-size: .82rem; text-underline-offset: .15em; }
.style-guide__manual { display: grid; gap: .4rem; margin-top: .8rem; }
.style-guide__manual textarea { padding: .65rem; color: var(--aito-ai-text); background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: 8px; font: inherit; }
@media (max-width: 1100px) { .style-guide__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 600px) { .style-guide__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
