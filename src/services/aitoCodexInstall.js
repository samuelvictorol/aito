export const codexInstallerVersion = '0.3.0'
export const codexInstallerFilename = 'AitoCodex-Setup.exe'
export const codexInstallerPath = `/downloads/${codexInstallerFilename}`
export const codexInstallerUrl = `${codexInstallerPath}?v=${codexInstallerVersion}`
export const codexOfficialUrl = 'https://apps.microsoft.com/detail/9plm9xgg6vks'
export const codexProductPath = '/aitoia-codex'
export const codexInstallSteps = [
  { icon: 'mdi-microsoft-windows', title: 'Instale o Codex oficial', text: 'Baixe o aplicativo da OpenAI para Windows. A instalação dispensa abrir o app ou fazer login. Se já estiver aberto, salve seu trabalho, clique com o botão direito no ícone junto ao relógio e escolha Sair (Exit).' },
  { icon: 'mdi-download-outline', title: 'Execute o instalador AitoCodex', text: `Abra ${codexInstallerFilename} na pasta de downloads. Ele configura o AitoCodex para o seu usuário do Windows e cria os atalhos na Área de Trabalho.` },
  { icon: 'mdi-key-outline', title: 'Conecte sua AitoKey e abra o AitoCodex', text: 'Em Meus produtos, clique em Gerenciar AitoKey e gere sua chave. Cole-a na janela de configuração ao final da instalação ou abra Configurar AitoKey mais tarde. Depois, abra o atalho AitoCodex e inicie uma conversa para usar sua carteira de AitoTokens.' },
]

export const codexOfferInterval = 15 * 60 * 1000

export function offersCodex(route, adminSession) {
  return route.name === 'user-app' && !adminSession && !route.query?.auth && route.query?.tab !== 'profile'
}

export function codexOfferDelay(now, lastShown) {
  const recordedAt = Number(lastShown)
  return recordedAt > 0 && recordedAt <= now ? Math.max(0, codexOfferInterval - (now - recordedAt)) : 0
}
