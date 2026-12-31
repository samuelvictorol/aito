// Set src to a file in public (e.g. /videos/apresentacao.mp4), an HTTPS
// video URL, or a YouTube watch/share URL. No video request is made while empty.
export const landingHeroVideo = Object.freeze({
  src: 'https://youtu.be/uOTy7V6n_WU',
  poster: ''
})

// Local fallback for the product monitor. The admin slot still takes precedence.
export const botBuilderHeroVideo = Object.freeze({
  src: '/whatsapp-solutions/aitozap-vsl.mp4',
  poster: '/whatsapp-solutions/aitozap-vsl.webp',
  captions: '/whatsapp-solutions/aitozap-vsl.pt-BR.vtt'
})

export const desktopSolutionVideos = Object.freeze({
  botBuilder: { src: '', poster: '' },
  notifications: { src: '', poster: '' },
  installation: { src: '', poster: '' },
})
