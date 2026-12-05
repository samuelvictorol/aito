<template>
  <q-layout view="hHh Lpr fFf" class="admin-app">
    <q-header class="business-header">
      <q-toolbar>
        <q-btn flat round dense icon="mdi-menu" aria-label="Abrir menu" @click="drawerOpen = !drawerOpen" />
        <q-toolbar-title>{{ sectionTitle }}</q-toolbar-title>
        <q-btn flat no-caps icon="mdi-forum-outline" label="Comunicação" aria-label="Comunicação" to="/admin/comunicacao" class="header-communication" />
        <q-btn-dropdown flat no-caps icon="mdi-web" label="Site" class="header-landings" aria-label="Abrir páginas do site">
          <q-list class="admin-landing-menu">
            <q-item v-close-popup clickable @click="openDetail('landing-videos')">
              <q-item-section avatar><q-icon name="mdi-movie-open-play-outline" /></q-item-section>
              <q-item-section>Vídeos do site e referências</q-item-section>
            </q-item>
            <q-separator dark />
            <q-item v-for="link in siteLinks" :key="link.route" v-close-popup clickable :to="{ name: link.route }">
              <q-item-section avatar><q-icon :name="link.icon" /></q-item-section>
              <q-item-section>{{ link.label }}</q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>
        <AdminPushBell />
        <span class="business-admin-name">{{ firstName }}</span>
        <q-btn flat round icon="mdi-logout" aria-label="Sair" @click="logout"><q-tooltip>Sair</q-tooltip></q-btn>
      </q-toolbar>
    </q-header>
    <q-drawer v-model="drawerOpen" show-if-above bordered :width="265" class="business-drawer">
      <div class="business-brand"><img src="/aito-logo-restored.png" alt="AitoSoftwares"/><strong>AitoSoftwares</strong></div>
      <q-list class="business-nav">
        <q-item clickable :active="tab === 'aito-tokens'" @click="openDetail('aito-tokens')">
          <q-item-section avatar><img src="/aitotokens.svg" alt="" width="24" height="24" /></q-item-section>
          <q-item-section>AitoTokens</q-item-section>
        </q-item>
        <q-item clickable to="/admin/comunicacao"><q-item-section avatar><q-icon name="mdi-forum-outline"/></q-item-section><q-item-section>Comunicação</q-item-section></q-item>
        <q-item clickable :active="tab === 'projects'" @click="openDetail('projects')"><q-item-section avatar><q-icon name="mdi-folder-star-outline"/></q-item-section><q-item-section>Projetos</q-item-section></q-item>
        <q-item clickable :active="tab === 'overview'" @click="openDetail('overview')"><q-item-section avatar><q-icon name="mdi-finance"/></q-item-section><q-item-section>Dashboard</q-item-section></q-item>
        <q-item clickable :active="['affiliates','coupons','affiliate-purchases'].includes(tab)" @click="openDetail('affiliates')"><q-item-section avatar><q-icon name="mdi-account-star-outline"/></q-item-section><q-item-section>Afiliados</q-item-section></q-item>
        <q-item clickable :active="tab === 'insta-downloader'" @click="openDetail('insta-downloader')"><q-item-section avatar><q-icon name="mdi-instagram"/></q-item-section><q-item-section>InstaDownloader</q-item-section></q-item>
        <q-item clickable :active="tab === 'giphy'" @click="openDetail('giphy')"><q-item-section avatar><q-icon name="mdi-file-gif-box"/></q-item-section><q-item-section>GIPHY</q-item-section></q-item>
        <q-expansion-item v-model="detailExpanded" icon="mdi-view-grid-outline" label="Detalhar" class="business-detail" @before-show="tab = 'detail'">
          <q-item v-for="item in sortedDetailOptions" :key="item.name" clickable :active="tab === item.name" @click="openDetail(item.name)">
            <q-item-section avatar><q-icon :name="item.icon" size="20px"/></q-item-section>
            <q-item-section>{{ item.label }}</q-item-section>
          </q-item>
        </q-expansion-item>
      </q-list>
      <div class="business-drawer-footer">Administração · AitoSoftwares</div>
    </q-drawer>
    <q-page-container>
      <q-page class="admin-app__page">
        <div class="admin-app__shell">
          <q-tab-panels v-model="tab" class="admin-app__panels">
            <q-tab-panel name="giphy"><AdminGiphy /></q-tab-panel>
            <q-tab-panel name="insta-downloader"><AdminInstaDownloader /></q-tab-panel>
            <q-tab-panel name="desktop-expirations"><DesktopExpirations/></q-tab-panel>
            <q-tab-panel name="email-templates"><AdminEmailTemplates /></q-tab-panel>
            <q-tab-panel name="landing-videos"><AdminLandingVideos /></q-tab-panel>
            <q-tab-panel name="aito-tokens"><AdminAitoTokensPanel @open-projects="openDetail('projects')" /></q-tab-panel>
            <q-tab-panel name="botbuilder-licenses"><BotBuilderLicensesManager /></q-tab-panel>
            <q-tab-panel name="access-security">
              <AdminPasswordChangeCard :auth-options="headers" @changed="finishPasswordChange" />
              <AuthenticationIntegrationCard />
            </q-tab-panel>
            <q-tab-panel name="site-assistant"><SiteAssistantHistoryManager /></q-tab-panel>
            <q-tab-panel name="overview"><BusinessDashboard /></q-tab-panel>

            <q-tab-panel name="detail">
              <section class="admin-app__section admin-detail-menu">
                <div class="admin-app__section-head"><div><p class="admin-app__eyebrow">Gestao detalhada</p></div></div>
                <div class="admin-detail-menu__grid">
                  <button v-for="item in sortedDetailOptions" :key="item.name" type="button" class="admin-detail-menu__item" @click="openDetail(item.name)"><q-icon :name="item.icon" size="26px" /><span>{{ item.label }}</span><small>{{ item.description }}</small><q-icon name="mdi-arrow-top-right" size="18px" class="admin-detail-menu__arrow" /></button>
                </div>
              </section>
            </q-tab-panel>

            <q-tab-panel name="leads">
              <section class="admin-app__section"><div class="admin-app__section-head"><div><p class="admin-app__eyebrow">01 / CAPTACAO</p></div><q-btn unelevated no-caps class="admin-app__primary" icon="mdi-plus" label="Cadastrar lead" @click="openLeadDialog()" /></div>
                <div class="admin-app__filters"><q-input v-model="leadSearch" outlined dense clearable label="Buscar por nome, email ou telefone" @keyup.enter="loadLeads"><template #prepend><q-icon name="mdi-magnify" /></template></q-input><q-select v-model="leadStatus" outlined dense clearable label="Status" :options="leadStatuses" emit-value map-options @update:model-value="loadLeads" /></div>
                <q-table flat bordered wrap-cells row-key="_id" class="admin-app__table" :rows="leads" :columns="leadColumns" :loading="loading.leads" :pagination.sync="leadPagination" no-data-label="Nenhum lead encontrado"><template #body-cell-type="props"><q-td :props="props"><span class="admin-app__tag">{{ props.row.flowType || props.row.source || 'landing' }}</span></q-td></template><template #body-cell-message="props"><q-td :props="props"><span class="admin-app__description">{{ preview(props.row.message) }}</span></q-td></template><template #body-cell-tags="props"><q-td :props="props"><span v-for="tag in props.row.tags || []" :key="tag" class="admin-app__tag">{{ tag }}</span></q-td></template><template #body-cell-actions="props"><q-td :props="props"><q-btn flat round dense icon="mdi-eye-outline" aria-label="Ver mensagem do lead" @click="openDetails(props.row)"><q-tooltip>Ver detalhes</q-tooltip></q-btn><q-btn flat round dense icon="mdi-pencil" aria-label="Editar lead" @click="openLeadDialog(props.row)" /><q-btn flat round dense color="negative" icon="mdi-delete-outline" aria-label="Excluir lead" @click="deleteLead(props.row)" /></q-td></template></q-table>
              </section>
            </q-tab-panel>

            <q-tab-panel v-for="personType in ['users', 'customers']" :key="personType" :name="personType">
              <section class="admin-app__section"><div class="admin-app__section-head"><div><p class="admin-app__eyebrow">{{ personType === 'users' ? '02 / AITOLEARN' : '03 / OPERACAO' }}</p></div><q-btn unelevated no-caps class="admin-app__primary" icon="mdi-account-plus-outline" :label="personType === 'users' ? 'Cadastrar usuario' : 'Cadastrar cliente'" @click="openPersonDialog(personType === 'customers' ? 'customer' : 'user')" /></div>
                <div class="admin-app__filters"><q-input v-model="personSearch" outlined dense clearable label="Buscar por nome, email ou telefone" @keyup.enter="loadPeople(personType === 'customers' ? 'customer' : 'user')"><template #prepend><q-icon name="mdi-magnify" /></template></q-input><q-btn outline no-caps icon="mdi-account-multiple-plus-outline" label="Exportar grupo para Comunicação" :disable="!(personType === 'users' ? users : customers).length" @click="exportContactGroup(personType)" /><q-btn flat no-caps icon="mdi-account-sync-outline" label="Corrigir grupo já importado" @click="repairContactGroup" /></div>
                <q-table flat bordered wrap-cells row-key="_id" class="admin-app__table" :rows="personType === 'users' ? users : customers" :columns="personColumns" :loading="loading[personType]" :pagination.sync="personPagination" no-data-label="Nenhum cadastro encontrado"><template #body-cell-role="props"><q-td :props="props"><span class="admin-app__tag">{{ props.row.role === 'customer' ? 'cliente' : 'usuario' }}</span></q-td></template><template #body-cell-active="props"><q-td :props="props"><q-icon :name="props.row.active ? 'mdi-check-circle' : 'mdi-close-circle'" :color="props.row.active ? 'positive' : 'negative'" /></q-td></template><template #body-cell-authentication="{ row }"><q-td><q-badge outline :color="row.googleAccount ? 'teal-8' : 'grey-8'" :label="row.googleAccount ? 'Google' : 'Senha'" /></q-td></template><template #body-cell-paid="props"><q-td :props="props"><LicensePaidAmount :licenses="props.row.botBuilderLicenses||[]" @changed="loadPeople(props.row.role)"/></q-td></template><template #body-cell-license="props"><q-td :props="props"><LicenseTokenList :licenses="props.row.botBuilderLicenses || []" @changed="loadPeople(props.row.role)" /><span v-if="!props.row.botBuilderLicenses?.length">—</span></q-td></template><template #body-cell-actions="props"><q-td :props="props"><q-btn flat round dense icon="mdi-gift-outline" aria-label="Notificar crédito de boas-vindas" :disable="!props.row.email || !props.row.active" @click="notifyWelcomeCredit(props.row)"><q-tooltip>Notificar crédito de boas-vindas</q-tooltip></q-btn><q-btn v-if="props.row.role==='customer'" flat round dense icon="mdi-key-plus" aria-label="Liberar licença" @click="licenseCustomer=props.row;licenseGrantOpen=true"><q-tooltip>Liberar licença e definir prazo</q-tooltip></q-btn><q-btn v-if="props.row.role==='customer'" flat round dense icon="mdi-email-fast-outline" aria-label="Reenviar boas-vindas" :disable="!props.row.email" @click="sendWelcome(props.row)"><q-tooltip>Reenviar boas-vindas e guia PDF</q-tooltip></q-btn><q-btn flat round dense icon="mdi-pencil" aria-label="Editar cadastro" @click="openPersonDialog(props.row.role, props.row)" /><q-btn v-if="props.row.role === 'customer' && !props.row.googleAccount" flat round dense icon="mdi-key-change" aria-label="Gerar nova senha" @click="generateCustomerPassword(props.row)"><q-tooltip>Gerar nova senha</q-tooltip></q-btn><q-btn flat round dense color="negative" icon="mdi-delete-outline" aria-label="Excluir cadastro" @click="deletePerson(props.row)" /></q-td></template></q-table>
              </section>
            </q-tab-panel>

            <q-tab-panel name="costs"><AdminCostManager /></q-tab-panel>
            <q-tab-panel name="tickets"><SupportTicketsPanel admin /></q-tab-panel>
            <q-tab-panel name="contracts"><ContractManager admin /></q-tab-panel>
            <q-tab-panel name="credentials"><CredentialManager admin /></q-tab-panel>
            <q-tab-panel name="projects"><ProjectManager admin /></q-tab-panel>
            <q-tab-panel name="invoices"><InvoiceManager admin /></q-tab-panel>
            <q-tab-panel name="courses"><CourseManager @open-payments="openCoursePayments" /></q-tab-panel>
            <q-tab-panel name="purchases"><CoursePurchaseManager :initial-course-id="purchaseCourseId" /></q-tab-panel>
            <q-tab-panel name="certificates"><CertificateManager /></q-tab-panel>
            <q-tab-panel name="course-comments"><CourseCommentManager /></q-tab-panel>
            <q-tab-panel name="affiliates"><AffiliateAdminPanel @open-withdrawals="openDetail('tickets')" @open-videos="openDetail('landing-videos')" /></q-tab-panel>
            <q-tab-panel name="coupons"><AffiliateAdminPanel initial-tab="coupons" @open-withdrawals="openDetail('tickets')" @open-videos="openDetail('landing-videos')" /></q-tab-panel>
            <q-tab-panel name="affiliate-purchases"><AffiliateAdminPanel @open-withdrawals="openDetail('tickets')" @open-videos="openDetail('landing-videos')" /></q-tab-panel>
            <q-tab-panel name="notifications"><AdminNotificationManager /></q-tab-panel>

            <q-tab-panel name="lgpd"><section class="admin-app__section"><div class="admin-app__section-head"><div><p class="admin-app__eyebrow">08 / GOVERNANCA</p></div><q-btn unelevated no-caps class="admin-app__primary" icon="mdi-content-save" label="Salvar documento" :loading="loading.policy" @click="savePolicy" /></div><div class="admin-app__policy-tabs"><button v-for="item in policies" :key="item.type" type="button" :class="{ 'is-active': policyDraft.type === item.type }" @click="selectPolicy(item)"><q-icon :name="item.type === 'privacy' ? 'mdi-shield-lock-outline' : 'mdi-file-document-outline'" /> {{ item.type === 'privacy' ? 'Politica de privacidade' : 'Termos de servico' }}</button></div><q-input v-model="policyDraft.title" outlined label="Titulo" /><q-input v-model="policyDraft.version" outlined label="Versao" class="q-mt-md" /><q-input v-model="policyDraft.content" outlined type="textarea" autogrow label="Conteudo" class="q-mt-md" /><div class="admin-app__policy-actions"><q-btn unelevated no-caps class="admin-app__primary" icon="mdi-content-save" label="Salvar" :loading="loading.policy" @click="savePolicy" /><q-btn flat no-caps color="negative" icon="mdi-delete-outline" label="Excluir documento salvo" @click="deletePolicy" /></div></section></q-tab-panel>
          </q-tab-panels>
        </div>
      </q-page>
    </q-page-container>

    <q-dialog v-model="leadDialog"><q-card class="admin-app__dialog"><q-card-section class="admin-app__dialog-head"><h3>{{ leadForm._id ? 'Editar lead' : 'Cadastrar lead' }}</h3><q-btn flat round dense icon="mdi-close" @click="leadDialog = false" /></q-card-section><q-card-section><q-form @submit.prevent="saveLead"><q-input v-model="leadForm.name" outlined label="Nome" :rules="[requiredRule]" /><q-input v-model="leadForm.email" outlined label="E-mail" class="q-mt-sm" /><q-input v-model="leadForm.phone" outlined label="Telefone" class="q-mt-sm" /><q-input v-model="leadForm.company" outlined label="Empresa" class="q-mt-sm" /><q-input v-model="leadForm.flowType" outlined label="Tipo do fluxo" class="q-mt-sm" /><q-input v-model="leadForm.message" outlined type="textarea" autogrow label="Mensagem" class="q-mt-sm" /><q-select v-model="leadForm.status" outlined label="Status" :options="leadStatuses" emit-value map-options class="q-mt-sm" /><q-btn unelevated no-caps type="submit" class="admin-app__primary full-width q-mt-md" label="Salvar lead" :loading="loading.save" /></q-form></q-card-section></q-card></q-dialog>

    <q-dialog v-model="personDialog" persistent><q-card class="admin-app__dialog"><q-card-section class="admin-app__dialog-head"><h3>{{ personForm._id ? 'Editar cadastro' : personForm.role === 'customer' ? 'Cadastrar cliente' : 'Cadastrar usuario' }}</h3><q-btn flat round dense icon="mdi-close" @click="personDialog = false" /></q-card-section><q-card-section><q-form @submit.prevent="savePerson"><q-input v-model="personForm.name" outlined label="Nome" :rules="[requiredRule]" /><q-banner v-if="personForm.role==='customer'" rounded class="q-mb-md bg-teal-1 text-teal-10">Informe pelo menos e-mail ou telefone. Cada um identifica um único cliente.</q-banner><q-input v-model.trim="personForm.email" outlined label="E-mail" type="email" class="q-mt-sm" :rules="personForm.role==='customer'?[identityRule,customerEmailRule]:[requiredRule]" /><q-input v-model.trim="personForm.phone" outlined label="Telefone com DDI" inputmode="tel" hint="Exemplo: +55 61 99999-9999" class="q-mt-sm" :rules="personForm.role==='customer'?[identityRule,customerPhoneRule]:[requiredRule]" /><q-input v-if="!personForm._id" v-model="personForm.password" outlined label="Senha inicial (opcional para clientes)" type="password" class="q-mt-sm" :rules="personForm.role==='customer'?[]:[requiredRule]" /><q-toggle v-model="personForm.active" label="Acesso ativo" color="positive" class="q-mt-sm" /><q-btn unelevated no-caps type="submit" class="admin-app__primary full-width q-mt-md" label="Salvar cadastro" :loading="loading.save" /></q-form></q-card-section></q-card></q-dialog>
    <q-dialog v-model="detailDialog"><q-card class="admin-app__dialog"><q-card-section class="admin-app__dialog-head"><div><p class="admin-app__eyebrow">Detalhes do lead</p><h3>{{ selectedDetail.name || 'Lead' }}</h3></div><q-btn flat round dense icon="mdi-close" aria-label="Fechar" @click="detailDialog = false" /></q-card-section><q-card-section class="admin-app__detail-body"><p>{{ selectedDetail.message || 'Sem mensagem cadastrada.' }}</p><div><span>Contato</span><strong>{{ selectedDetail.email || selectedDetail.phone || '-' }}</strong></div><div><span>Visitas / rede observada pelo servidor</span><strong>{{ selectedDetail.visitCount || 0 }} · {{ selectedDetail.lastNetwork || 'Não disponível' }}</strong></div><div><span>Primeira campanha</span><pre>{{ selectedDetail.firstCampaign || {} }}</pre></div><div><span>Campanha recente</span><pre>{{ selectedDetail.lastCampaign || {} }}</pre></div><q-timeline color="teal"><q-timeline-entry v-for="(event,index) in [...(selectedDetail.journey || [])].reverse()" :key="index" :title="event.path" :subtitle="formatDate(event.at)"><span>{{ event.source }} · {{ journeyEventLabel(event.event) }}</span></q-timeline-entry></q-timeline></q-card-section></q-card></q-dialog>
    <LicenseTermDialog v-model="licenseGrantOpen" :customer="licenseCustomer" mode="grant" @saved="loadPeople('customer')"/><GeneratedCredentialsDialog v-model="credentialsDialogOpen" :customer="generatedCredentials.customer" :password="generatedCredentials.password" />
  </q-layout>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import { api } from 'boot/axios'
import 'src/css/admin-overlays.css'
import AuthenticationIntegrationCard from 'components/AuthenticationIntegrationCard.vue'
import AdminPasswordChangeCard from 'components/AdminPasswordChangeCard.vue'
import LicenseTokenList from 'components/LicenseTokenList.vue'
import LicenseTermDialog from 'components/LicenseTermDialog.vue'
import FinanceDashboard from 'components/FinanceDashboard.vue'
import BusinessDashboard from 'components/BusinessDashboard.vue'
import LicensePaidAmount from 'components/LicensePaidAmount.vue'
import AdminCostManager from 'components/AdminCostManager.vue'
import SupportTicketsPanel from 'components/SupportTicketsPanel.vue'
import ContractManager from 'components/ContractManager.vue'
import CredentialManager from 'components/CredentialManager.vue'
import GeneratedCredentialsDialog from 'components/GeneratedCredentialsDialog.vue'
import ProjectManager from 'components/ProjectManager.vue'
import InvoiceManager from 'components/InvoiceManager.vue'
import CourseManager from 'components/CourseManager.vue'
import CoursePurchaseManager from 'components/CoursePurchaseManager.vue'
import CertificateManager from 'components/CertificateManager.vue'
import CourseCommentManager from 'components/CourseCommentManager.vue'
import AdminNotificationManager from 'components/AdminNotificationManager.vue'
import AdminPushBell from 'components/AdminPushBell.vue'
import DesktopExpirations from 'components/DesktopExpirations.vue'
import BotBuilderLicensesManager from 'components/BotBuilderLicensesManager.vue'
import SiteAssistantHistoryManager from 'components/SiteAssistantHistoryManager.vue'

const AdminGiphy = defineAsyncComponent(() => import('components/AdminGiphy.vue'))
const AdminInstaDownloader = defineAsyncComponent(() => import('components/AdminInstaDownloader.vue'))
const AdminEmailTemplates = defineAsyncComponent(() => import('components/AdminEmailTemplates.vue'))
const AdminAitoTokensPanel = defineAsyncComponent(() => import('components/AdminAitoTokensPanel.vue'))
const AdminLandingVideos = defineAsyncComponent(() => import('components/AdminLandingVideos.vue'))
const AffiliateAdminPanel = defineAsyncComponent(() => import('components/AffiliateAdminPanel.vue'))
const siteLinks = [
  { route: 'landing-3d', label: 'Site AitoSoftwares', icon: 'mdi-home-outline' },
  { route: 'bio-links', label: 'Links da bio', icon: 'mdi-link-variant' },
  { route: 'whatsapp-solutions-product', label: 'Aplicativo Desktop', icon: 'mdi-microsoft-windows' },
  { route: 'communication-demo', label: 'Demonstração de Comunicação', icon: 'mdi-play-box-outline' },
  { route: 'aito-tokens-product', label: 'AitoTokens', icon: 'mdi-circle-multiple-outline' },
  { route: 'affiliate-landing', label: 'Programa de afiliados', icon: 'mdi-account-star-outline' },
  { route: 'aito-ia', label: 'Chat AitoIA', icon: 'mdi-chat-processing-outline' },
  { route: 'aito-ia-video-studio', label: 'AitoIA VideoStudio', icon: 'mdi-movie-open-outline' },
  { route: 'video-studio-tester', label: 'Estúdio de vídeo de testes', icon: 'mdi-code-tags' },
  { route: 'aito-ia-marketing-studio', label: 'Estúdio de Marketing', icon: 'mdi-image-edit-outline' },
  { route: 'aitolearn-catalog', label: 'AitoLearn', icon: 'mdi-school-outline' },
  { route: 'notification-generator', label: 'Gerador de notificações', icon: 'mdi-bell-plus-outline' },
  { route: 'user-app', label: 'Área do cliente', icon: 'mdi-account-circle-outline' },
]

const initialTab = value => ['access-security', 'aito-tokens', 'projects', 'insta-downloader', 'giphy', 'affiliates', 'coupons', 'affiliate-purchases'].includes(value) ? value : 'aito-tokens'

export default {
  name: 'AdminPanelPage',
  components: { AdminGiphy, AdminInstaDownloader, AdminLandingVideos, AdminAitoTokensPanel, AdminEmailTemplates, DesktopExpirations,AdminPushBell, BusinessDashboard, LicensePaidAmount, LicenseTermDialog, AuthenticationIntegrationCard, AdminPasswordChangeCard, LicenseTokenList, FinanceDashboard, AdminCostManager, SupportTicketsPanel, ContractManager, CredentialManager, ProjectManager, InvoiceManager, CourseManager, CoursePurchaseManager, CertificateManager, CourseCommentManager, AffiliateAdminPanel, AdminNotificationManager, BotBuilderLicensesManager, SiteAssistantHistoryManager, GeneratedCredentialsDialog },
  watch: {
    '$route.query.tab' (tab) { this.openDetail(initialTab(tab)) },
  },
  data () {
    return {
      siteLinks,
      drawerOpen:false,detailExpanded:false,licenseGrantOpen:false,licenseCustomer:null, tab: initialTab(this.$route.query.tab), token: localStorage.getItem('aito_admin_token'), admin: {}, leads: [], users: [], customers: [], policies: [], purchaseCourseId: '', leadSearch: '', leadStatus: '', personSearch: '', leadDialog: false, personDialog: false, detailDialog: false, selectedDetail: {}, credentialsDialogOpen: false, generatedCredentials: { customer: {}, password: '' }, leadForm: this.emptyLead(), personForm: this.emptyPerson('user'), policyDraft: {},
      detailOptions: [{ name: 'email-templates', label: 'Modelos de e-mail', description: 'Prévia de e-mails do sistema e histórico de envios.', icon: 'mdi-email-multiple-outline' }, {name:'desktop-expirations',label:'Desktop · vencimentos',description:'Licenças próximas de vencer ou expiradas.',icon:'mdi-calendar-clock'},{name:'notification-generator',label:'Gerar notificações',description:'Abrir o gerador de notificações.',icon:'mdi-bell-plus-outline'},{ name: 'courses', label: 'Cursos', description: 'Trilhas, aulas, materiais e marketplace.', icon: 'mdi-school-outline' }, { name: 'leads', label: 'Leads', description: 'Captacao e acompanhamento de oportunidades.', icon: 'mdi-account-multiple-outline' }, { name: 'users', label: 'Usuarios', description: 'Acessos, perfis e contas AitoLearn.', icon: 'mdi-account-outline' }, { name: 'customers', label: 'Clientes', description: 'Cadastros e acessos de clientes.', icon: 'mdi-briefcase-outline' }, { name: 'costs', label: 'Custos', description: 'Lancamentos financeiros e anexos.', icon: 'mdi-cash-multiple' }, { name: 'tickets', label: 'Chamados e saques', description: 'Suporte e solicitações de saque.', icon: 'mdi-lifebuoy' }, { name: 'contracts', label: 'Contratos', description: 'Documentos e acordos vinculados.', icon: 'mdi-file-document-outline' }, { name: 'credentials', label: 'Credenciais', description: 'Chaves e acessos compartilhados.', icon: 'mdi-key-chain-variant' }, { name: 'invoices', label: 'Notas fiscais', description: 'Documentos fiscais e valores emitidos.', icon: 'mdi-receipt-text-outline' }, { name: 'purchases', label: 'Compras de cursos', description: 'Pagamentos e interesse por curso.', icon: 'mdi-cart-outline' }, { name: 'certificates', label: 'Certificados', description: 'Certificados gerados e verificacao.', icon: 'mdi-certificate-outline' }, { name: 'course-comments', label: 'Comentarios', description: 'Moderacao das conversas nas aulas.', icon: 'mdi-comment-text-multiple-outline' }, { name: 'affiliates', label: 'Afiliados', description: 'Parceiros, perfis e acessos.', icon: 'mdi-account-star-outline' }, { name: 'coupons', label: 'Cupons', description: 'Descontos e vínculos monitorados.', icon: 'mdi-ticket-percent-outline' }, { name: 'affiliate-purchases', label: 'Vendas afiliadas', description: 'Licenças do kit, cupons e comissões.', icon: 'mdi-chart-line' }, { name: 'notifications', label: 'Notificações', description: 'Envios manuais pelo sininho.', icon: 'mdi-bell-outline' }],
      leadStatuses: [{ label: 'Novo', value: 'new' }, { label: 'Contatado', value: 'contacted' }, { label: 'Qualificado', value: 'qualified' }, { label: 'Fechado', value: 'closed' }],
      leadColumns: [{name:'visitCount',label:'Visitas',field:r=>r.visitCount||0,sortable:true},{name:'firstSource',label:'Origem inicial',field:r=>r.firstSource||r.source},{name:'lastSource',label:'Origem recente',field:'lastSource'},{ name: 'name', label: 'Nome', field: 'name', align: 'left', sortable: true }, { name: 'email', label: 'Contato', field: row => row.email || row.phone || '-', align: 'left' }, { name: 'type', label: 'Tipo', field: 'flowType', align: 'left' }, { name: 'message', label: 'Mensagem', field: 'message', align: 'left' }, { name: 'tags', label: 'Tags', field: 'tags', align: 'left' }, { name: 'status', label: 'Status', field: 'status', align: 'left' }, { name: 'createdAt', label: 'Entrada', field: row => this.formatDate(row.createdAt), align: 'left' }, { name: 'actions', label: '', align: 'right' }],
      personColumns: [{ name: 'name', label: 'Nome', field: 'name', align: 'left', sortable: true }, { name: 'email', label: 'E-mail', field: 'email', align: 'left' }, { name: 'phone', label: 'Telefone', field: 'phone', align: 'left' }, { name: 'role', label: 'Tipo', field: 'role', align: 'left' }, { name: 'authentication', label: 'Acesso', field: 'googleAccount', align: 'left' }, {name:'paid',label:'Valor pago',align:'left'}, { name: 'license', label: 'Produtos e licenças', field: row => row.botBuilderLicenses?.length || 0, align: 'left' }, { name: 'active', label: 'Ativo', field: 'active', align: 'center' }, { name: 'actions', label: '', align: 'right' }],
      leadPagination: { page: 1, rowsPerPage: 8 }, personPagination: { page: 1, rowsPerPage: 8 }, loading: { leads: false, users: false, customers: false, policy: false, save: false }
    }
  },
  computed: {
    sortedDetailOptions () { return [...this.detailOptions.filter(item => !['affiliates','coupons','affiliate-purchases'].includes(item.name)),{name:'botbuilder-licenses',label:'Kit · planos e licenças',description:'Produto, downloads e licenças.',icon:'mdi-shield-key-outline'},{name:'access-security',label:'Segurança de acesso',description:'Integração de e-mail e multifator.',icon:'mdi-email-lock-outline'},{name:'site-assistant',label:'Assistente do site',description:'Conversas e atendimento no site.',icon:'mdi-message-text-outline'},{name:'lgpd',label:'LGPD',description:'Privacidade e termos de serviço.',icon:'mdi-shield-lock-outline'}].sort((a,b)=>a.label.localeCompare(b.label,'pt-BR')) },
    sectionTitle () {
      const main = { giphy: 'GIPHY', 'insta-downloader': 'InstaDownloader', 'aito-tokens': 'AitoTokens', overview: 'Dashboard', projects: 'Projetos', detail: 'Detalhar', 'landing-videos': 'Site · Vídeos', affiliates: 'Afiliados', coupons: 'Afiliados', 'affiliate-purchases': 'Afiliados' }
      return main[this.tab] || this.sortedDetailOptions.find(item => item.name === this.tab)?.label || 'Administração'
    },
    firstName () { return String(this.admin.name || 'Admin Aito').trim().split(/\s+/)[0] },
    headers () { return { headers: { Authorization: `Bearer ${this.token}` } } },
    navigationTab: {
      get () { return ['projects', 'overview', 'detail', 'lgpd', 'botbuilder-licenses', 'site-assistant', 'access-security', 'customers'].includes(this.tab) ? this.tab : 'detail' },
      set (value) { this.tab = value }
    }
  },
  mounted () {
    document.body.classList.add('aito-admin-dark')
    try { this.admin = JSON.parse(localStorage.getItem('aito_admin_user') || '{}') } catch (error) { this.admin = {} }
    this.loadAll()
  },
  beforeUnmount () { document.body.classList.remove('aito-admin-dark') },
  methods: {
    journeyEventLabel(event) { return ({page_view:'Página visitada',interest_chatbots:'Interesse em chatbots e IA',interest_notifications:'Interesse em disparos oficiais',demo_open:'Abriu a demonstração',whatsapp_open:'Abriu o WhatsApp',offer_open:'Consultou a oferta',checkout_start:'Iniciou a compra',checkout_created:'Checkout gerado',payment_verified:'Pagamento confirmado pelo provedor',purchase_access_issued:'Link pessoal entregue',desktop_download_requested:'Solicitou o instalador',desktop_download_completed:'Download concluído',product_portal_opened:'Acessou a compra'})[event] || event },
    emptyLead () { return { name: '', email: '', phone: '', company: '', message: '', flowType: '', status: 'new', tags: [] } },
    emptyPerson (role) { return { name: '', email: '', phone: '', password: '', active: true, role } },
    identityRule () { return Boolean(this.personForm.email?.trim()||this.personForm.phone?.trim()) || 'Informe um e-mail ou telefone.' },
    customerEmailRule(value) { return !String(value||'').trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim()) || 'Informe um e-mail válido.' },
    customerPhoneRule(value) { return !String(value||'').trim() || /^\d{10,15}$/.test(String(value).replace(/\D/g,'')) || 'Informe telefone com DDI, entre 10 e 15 dígitos.' },
    requiredRule (value) { return Boolean(String(value || '').trim()) || 'Preencha este campo.' },
    formatDate (value) { return value ? new Date(value).toLocaleDateString('pt-BR') : '-' },
    preview (value) { const text = String(value || '').trim(); return text.length > 48 ? `${text.slice(0, 48)}...` : text || '-' },
    async loadAll () { await Promise.all([this.loadLeads(), this.loadPeople('user'), this.loadPeople('customer'), this.loadPolicies()]) },
    async loadLeads () { this.loading.leads = true; try { const { data } = await api.get('/admin/leads', { ...this.headers, params: { q: this.leadSearch, status: this.leadStatus } }); this.leads = data.data || [] } catch (error) { this.notifyError(error) } finally { this.loading.leads = false } },
    exportContactGroup (type) {
      const rows = this[type].filter(row => row.active && row.email)
      if (!rows.length || rows.length > 500) {
        this.$q.notify({ type: 'warning', message: 'Use a busca para selecionar até 500 cadastros ativos com e-mail.' })
        return
      }
      this.$q.dialog({
        title: 'Exportar grupo para Comunicação',
        message: `${rows.length} cadastros ativos da lista atual. A exportação inclui e-mail, telefone válido e permissões dos canais. Informe o nome do grupo.`,
        prompt: { model: '', type: 'text', isValid: value => Boolean(value.trim()) && value.length <= 120 },
        cancel: true,
      }).onOk(async name => {
        try {
          const { data } = await api.post('/admin/communication/contact-group',
            { name, role: type === 'customers' ? 'customer' : 'user', ids: rows.map(row => row._id) }, this.headers)
          this.$q.notify({ type: 'positive', message: `Grupo criado com ${data.data.count} contatos, ${data.data.phoneCount} com telefone.` })
        } catch (error) { this.notifyError(error) }
      })
    },
    repairContactGroup () {
      this.$q.dialog({
        title: 'Corrigir grupo já importado',
        message: 'Informe o nome exato do grupo na Comunicação. Os membros continuam no mesmo grupo.',
        prompt: { model: '', type: 'text', isValid: value => Boolean(value.trim()) && value.trim().length <= 120 },
        cancel: true,
      }).onOk(async name => {
        try {
          const { data: { data } } = await api.post('/admin/communication/contact-group/repair', { name }, this.headers)
          const summary = `${data.count} contatos conferidos, ${data.phoneCount} com telefone. WhatsApp Web: ${data.channels.whatsapp_web}, Cloud: ${data.channels.whatsapp_cloud}, e-mail: ${data.channels.email}.`
          const skipped = [
            data.conflictCount && `${data.conflictCount} conflitos de telefone`,
            data.missingCount && `${data.missingCount} sem cadastro ativo correspondente`,
          ].filter(Boolean)
          const details = skipped.length ? ` ${skipped.join(' · ')}.` : ''
          this.$q.notify({ type: skipped.length ? 'warning' : 'positive', message: summary + details, timeout: 9000 })
        } catch (error) { this.notifyError(error) }
      })
    },
    notifyWelcomeCredit (person) {
      this.$q.dialog({ title: 'Crédito de boas-vindas', message: `Confirmar o bônus de ${person.email} e avisar por e-mail?`, cancel: true }).onOk(async () => {
        try {
          const { data } = await api.post(`/admin/communication/welcome-credit/${person._id}`, {}, this.headers)
          this.$q.notify({ type: 'positive', message: data.data.alreadySent ? 'O aviso já foi enviado.' : 'O Gmail aceitou o aviso de crédito.' })
        } catch (error) { this.notifyError(error) }
      })
    },
    async loadPeople (role) { const key = role === 'customer' ? 'customers' : 'users'; this.loading[key] = true; try { const { data } = await api.get(`/admin/${key}`, { ...this.headers, params: { q: this.personSearch } }); this[key] = data.data || [] } catch (error) { this.notifyError(error) } finally { this.loading[key] = false } },
    async loadPolicies () { try { const { data } = await api.get('/admin/policies', this.headers); this.policies = data.data || []; this.selectPolicy(this.policies[0]) } catch (error) { this.notifyError(error) } },
    selectPolicy (policy) { if (policy) this.policyDraft = { ...policy } },
    openDetail (name) { if(name==='notification-generator'){this.$router.push('/gn');return}this.tab = name; if(this.$q.screen.lt.md)this.drawerOpen=false },
    openCoursePayments (course) { this.purchaseCourseId = course?._id || ''; this.tab = 'purchases' },
    openLeadDialog (lead) { this.leadForm = lead ? { ...lead } : this.emptyLead(); this.leadDialog = true },
    openDetails (lead) { this.selectedDetail = lead; this.detailDialog = true },
    async saveLead () { this.loading.save = true; try { const id = this.leadForm._id; const result = id ? await api.put(`/admin/leads/${id}`, this.leadForm, this.headers) : await api.post('/admin/leads', this.leadForm, this.headers); if (id) this.leads = this.leads.map(item => item._id === id ? result.data.data : item); else this.leads.unshift(result.data.data); this.leadDialog = false; this.$q.notify({ type: 'positive', message: 'Lead salvo.' }) } catch (error) { this.notifyError(error) } finally { this.loading.save = false } },
    deleteLead (lead) { this.$q.dialog({ title: 'Excluir lead', message: `Remover ${lead.name}?`, cancel: true, persistent: true }).onOk(async () => { try { await api.delete(`/admin/leads/${lead._id}`, this.headers); this.leads = this.leads.filter(item => item._id !== lead._id); this.$q.notify({ type: 'positive', message: 'Lead removido.' }) } catch (error) { this.notifyError(error) } }) },
    openPersonDialog (role, person) { if (person) { this.personForm = { _id:person._id,name:person.name||'',email:person.email||'',phone:person.phone||'',active:person.active!==false,role:person.role,password:'' } } else this.personForm = this.emptyPerson(role); this.personDialog = true },
    async savePerson () { this.loading.save = true; const role = this.personForm.role; const resource = role === 'customer' ? 'customers' : 'users'; try { const id = this.personForm._id; const payload={name:this.personForm.name.trim(),email:this.personForm.email.trim(),phone:this.personForm.phone.trim(),active:this.personForm.active,...(!id&&this.personForm.password?{password:this.personForm.password}:{})}; const result = id ? await api.put(`/admin/${resource}/${id}`, payload, this.headers) : await api.post(`/admin/${resource}`, payload, this.headers); const key = role === 'customer' ? 'customers' : 'users'; if (id) this[key] = this[key].map(item => item._id === id ? result.data.data : item); else this[key].unshift(result.data.data); this.personDialog = false; if(result.data.temporaryPassword){this.generatedCredentials={customer:result.data.data,password:result.data.temporaryPassword};this.credentialsDialogOpen=true} this.$q.notify({ type: 'positive', message: 'Cadastro salvo.' }) } catch (error) { this.notifyError(error) } finally { this.loading.save = false } },
    generateCustomerPassword (customer) { this.$q.dialog({ title: 'Gerar nova senha', message: `A senha atual de ${customer.name} sera substituida. Continuar?`, cancel: true, persistent: true }).onOk(async () => { try { const { data } = await api.post(`/admin/customers/${customer._id}/generate-password`, {}, this.headers); this.generatedCredentials = { customer: data.data, password: data.temporaryPassword }; this.credentialsDialogOpen = true; this.$q.notify({ type: 'positive', message: 'Nova senha gerada.' }) } catch (error) { this.notifyError(error) } }) },
    deletePerson (person) { const role = person.role === 'customer' ? 'customers' : 'users'; this.$q.dialog({ title: 'Excluir cadastro', message: `Remover ${person.name}?`, cancel: true, persistent: true }).onOk(async () => { try { await api.delete(`/admin/${role}/${person._id}`, this.headers); this[role] = this[role].filter(item => item._id !== person._id); this.$q.notify({ type: 'positive', message: 'Cadastro removido.' }) } catch (error) { this.notifyError(error) } }) },
    sendWelcome (customer) { this.$q.dialog({title:'Reenviar boas-vindas',message:'Enviar o acesso, a chave da licença e o guia PDF para '+customer.email+'?',cancel:true,persistent:true}).onOk(async()=>{try{await api.post('/admin/customers/'+customer._id+'/welcome',{},this.headers);this.$q.notify({type:'positive',message:'E-mail adicionado à fila de envio.'})}catch(error){this.notifyError(error)}}) },
    async savePolicy () { this.loading.policy = true; try { const { data } = await api.put(`/admin/policies/${this.policyDraft.type}`, this.policyDraft, this.headers); this.policyDraft = data.data; this.policies = this.policies.map(item => item.type === data.data.type ? data.data : item); this.$q.notify({ type: 'positive', message: 'Documento atualizado.' }) } catch (error) { this.notifyError(error) } finally { this.loading.policy = false } },
    deletePolicy () { this.$q.dialog({ title: 'Excluir documento', message: 'A rota publica usara o texto padrao.', cancel: true, persistent: true }).onOk(async () => { try { await api.delete(`/admin/policies/${this.policyDraft.type}`, this.headers); await this.loadPolicies(); this.$q.notify({ type: 'positive', message: 'Documento excluido.' }) } catch (error) { this.notifyError(error) } }) },
    notifyError (error) { this.$q.notify({ type: 'negative', message: error.response?.data?.message || 'Nao foi possivel concluir a operacao.' }) },
    clearAdminSession () {
      this.token = ''
      localStorage.removeItem('aito_admin_token')
      localStorage.removeItem('aito_admin_user')
    },
    async finishPasswordChange () {
      this.clearAdminSession()
      await this.$router.replace({ name: 'admin-login' })
      this.$q.notify({ type: 'positive', message: 'Senha alterada. Entre novamente com seu e-mail e a nova senha.' })
    },
    async logout () { try { await api.post('/auth/logout',{}, {headers:{Authorization:'Bearer '+localStorage.getItem('aito_admin_token')}}) } catch { this.$q.notify({type:'negative',message:'Não foi possível encerrar a sessão. Tente novamente.'}); return } this.clearAdminSession(); this.$router.push('/admin/login') }
  }
}
</script>

<style scoped>
.admin-app { color: #ebfffb; background: #03090b; }
.admin-app__page { min-height: 100vh; background: radial-gradient(circle at 90% 0, rgba(19,188,157,.12), transparent 30rem), linear-gradient(rgba(19,188,157,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(19,188,157,.045) 1px, transparent 1px), #03090b; background-size: auto, 72px 72px, 72px 72px, auto; }
.admin-app__shell { width: min(1380px, calc(100% - 2rem)); margin: auto; padding: 1rem 0 3rem; }
.admin-app__header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 1rem; border-bottom: 1px solid rgba(19,188,157,.2); }
.admin-app__brand, .admin-app__session { display: flex; align-items: center; gap: .7rem; }
.admin-app__brand img { width: 36px; height: 36px; }
.admin-app__brand strong { display: block; color: #effffb; font-size: .78rem; letter-spacing: .12em; }
.admin-app__brand small { display: block; margin-top: .2rem; color: rgba(229,255,250,.55); font-size: .65rem; }
.admin-app__session { color: #8fffee; font-size: .76rem; }
.admin-app__hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; padding: 7vh 0 2.5rem; }
.admin-app__eyebrow { margin: 0 0 .7rem; color: #8fffee; font-size: .67rem; font-weight: 900; letter-spacing: .15em; text-transform: uppercase; }
.admin-app__hero h1, .admin-app__section h2 { margin: 0; color: #effffb; font-size: clamp(2rem, 4vw, 4rem); line-height: 1; }
.admin-app__hero p:last-child, .admin-app__section-head span { max-width: 32rem; color: rgba(229,255,250,.62); line-height: 1.5; font-size: .8rem; }
.admin-app__stats { display: flex; gap: .6rem; }
.admin-app__stats span { display: grid; gap: .25rem; min-width: 5rem; padding: .7rem; border: 1px solid rgba(19,188,157,.22); border-radius: .55rem; color: rgba(229,255,250,.58); font-size: .66rem; }
.admin-app__stats strong { color: #8fffee; font-size: 1.2rem; }
.admin-app__tabs { border: 1px solid rgba(19,188,157,.2); border-radius: .7rem .7rem 0 0; background: rgba(3,25,26,.7); }
.admin-app__tabs :deep(.q-tab) { min-height: 68px; padding: .55rem 1.15rem; color: rgba(239,255,251,.68); transition: color .2s ease, background .2s ease; }
.admin-app__tabs :deep(.q-tab:hover) { color: #effffb; background: rgba(19,188,157,.08); }
.admin-app__tabs :deep(.q-tab--active) { color: #8fffee; background: rgba(19,188,157,.12); }
.admin-app__tabs :deep(.q-tab__icon) { margin-bottom: .2rem; font-size: 1.35rem; }
.admin-app__tabs :deep(.q-tab__label) { font-size: .72rem; font-weight: 800; letter-spacing: .02em; }
.admin-app__panels { border: 1px solid rgba(19,188,157,.2); border-top: 0; border-radius: 0 0 .7rem .7rem; background: rgba(3,25,26,.7); }
.admin-app__section { padding: .5rem; }
.admin-app__section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 1.4rem; }
.admin-app__primary { color: #03110f; background: linear-gradient(135deg, #8fffee, #13bc9d); font-weight: 800; }
.admin-app__filters { display: grid; grid-template-columns: minmax(240px, 1fr) 180px; gap: .7rem; margin-bottom: 1rem; }
.admin-app__filters :deep(.q-field__control), .admin-app__dialog :deep(.q-field__control), .admin-app__section :deep(.q-field__control) { color: #effffb; background: rgba(7,40,40,.74); }
.admin-app__filters :deep(.q-field__native), .admin-app__filters :deep(.q-field__label), .admin-app__dialog :deep(.q-field__native), .admin-app__dialog :deep(.q-field__label), .admin-app__section :deep(.q-field__native), .admin-app__section :deep(.q-field__label) { color: rgba(239,255,251,.78); }
.admin-app__table { color: #effffb; border-color: rgba(19,188,157,.2); background: rgba(3,16,18,.58); }
.admin-app__table :deep(th) { color: #8fffee; font-size: .7rem; }
.admin-app__table :deep(td) { color: rgba(239,255,251,.78); font-size: .72rem; }
.admin-app__tag { display: inline-block; margin: .1rem; padding: .25rem .4rem; border: 1px solid rgba(19,188,157,.26); border-radius: 999px; color: #8fffee; background: rgba(19,188,157,.08); font-size: .6rem; }
.admin-app__description { display: inline-block; max-width: 18rem; white-space: normal; }
.admin-app__overview { display: grid; grid-template-columns: repeat(4, 1fr); gap: .8rem; }
.admin-app__policy-tabs { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.2rem; }
.admin-app__policy-tabs button { display: inline-flex; align-items: center; gap: .4rem; padding: .65rem .8rem; border: 1px solid rgba(19,188,157,.22); border-radius: .55rem; color: rgba(239,255,251,.68); background: rgba(19,188,157,.06); cursor: pointer; font: inherit; font-size: .7rem; }
.admin-app__policy-tabs button.is-active { color: #03110f; background: linear-gradient(135deg, #8fffee, #13bc9d); font-weight: 800; }
.admin-app__policy-actions { display: flex; gap: .6rem; margin-top: 1rem; }
.admin-app__dialog { width: min(94vw, 540px); color: #effffb; background: #061819; border: 1px solid rgba(19,188,157,.3); }
.admin-app__dialog-head { display: flex; align-items: center; justify-content: space-between; }
.admin-app__dialog h3 { margin: 0; font-size: 1.1rem; }
.admin-app__detail-body { display: grid; gap: .8rem; color: rgba(239,255,251,.82); }
.admin-app__detail-body p { margin: 0; white-space: pre-wrap; line-height: 1.6; }
.admin-app__detail-body div { display: flex; justify-content: space-between; gap: 1rem; padding-top: .7rem; border-top: 1px solid rgba(143,255,238,.1); }
.admin-app__detail-body span { color: rgba(229,255,250,.58); }
.admin-detail-menu__grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .75rem; }
.admin-detail-menu__item { position: relative; display: grid; gap: .45rem; min-height: 138px; padding: 1rem; border: 1px solid rgba(19,188,157,.22); border-radius: .7rem; color: #effffb; background: linear-gradient(145deg, rgba(9,48,47,.76), rgba(3,20,21,.72)); text-align: left; cursor: pointer; font: inherit; transition: border-color .2s ease, transform .2s ease, background .2s ease, box-shadow .2s ease; }
.admin-detail-menu__item:hover, .admin-detail-menu__item:focus-visible { border-color: rgba(143,255,238,.7); background: linear-gradient(145deg, rgba(13,75,70,.82), rgba(3,24,25,.78)); box-shadow: 0 12px 28px rgba(0,0,0,.18), 0 0 22px rgba(19,188,157,.1); transform: translateY(-2px); outline: none; }
.admin-detail-menu__item > .q-icon:first-child { color: #50dcc4; }
.admin-detail-menu__item span { color: #8fffee; font-size: .82rem; font-weight: 900; }
.admin-detail-menu__item small { max-width: 22ch; color: rgba(229,255,250,.58); font-size: .68rem; line-height: 1.45; }
.admin-detail-menu__arrow { position: absolute; right: .8rem; bottom: .8rem; color: #8fffee; }
@media (max-width: 900px) { .admin-app__hero, .admin-app__section-head { align-items: flex-start; flex-direction: column; } .admin-app__stats { width: 100%; flex-wrap: wrap; } .admin-app__stats span { flex: 1; } .admin-app__filters { grid-template-columns: 1fr; } }
@media (max-width: 900px) { .admin-detail-menu__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .admin-app__overview { grid-template-columns: 1fr; } .admin-app__brand small { display: none; } .admin-app__hero { padding-top: 5vh; } .admin-detail-menu__grid { grid-template-columns: 1fr; } .admin-detail-menu__item { min-height: 112px; } }
.admin-app__panels:has(.builder-page),.admin-app__panels :deep(.q-panel:has(.builder-page)){overflow:visible}
@media (max-width: 900px) { .admin-app__shell:has(.builder-page) { width: 100%; padding-inline: 4px; } .admin-app__panels:has(.builder-page) { border-inline: 0; } }
</style>

<style scoped>
.admin-app{color:#173e32;background:#f3faf6}.admin-app__page{background:radial-gradient(ellipse at top right,#d9f2e9,transparent 50%),#f4faf6}.admin-app__shell{width:100%;padding:26px;max-width:1600px;margin:auto}.business-header{background:#ffffffed;color:#254b3e;border-bottom:1px solid #d6e8df;backdrop-filter:blur(15px)}.business-header .q-toolbar{min-height:68px;padding:0 24px;gap:13px}.business-header .q-toolbar__title{font-size:17px;font-weight:750}.business-admin-name{font-size:12px;color:#52776a}.business-brand{height:90px;display:flex;gap:13px;align-items:center;padding:22px;color:#183a30}.business-brand img{width:40px;height:40px;object-fit:contain}.business-brand strong{font-size:18px}.business-nav{padding:12px}.business-nav :deep(.q-item){min-height:49px;border-radius:14px;color:#4a685c;margin-bottom:5px}.business-nav :deep(.q-item__section--avatar){min-width:40px;color:#178971}.business-nav :deep(.q-item--active){background:linear-gradient(90deg,#c3f1df,#e8f8ef);color:#087057;font-weight:750}.business-detail{margin-top:8px;border-radius:17px;background:#faf7eb}.business-detail :deep(.q-expansion-item__content){padding-left:10px}.business-detail :deep(.q-item){font-size:13px}.business-drawer-footer{color:#89a194;font-size:10px;padding:25px}.admin-app__panels{border:1px solid #d0e7db;background:#ffffffbf;border-radius:20px;overflow:hidden}.admin-app__panels :deep(.q-tab-panel){padding:26px}.admin-app__table{background:#fff;color:#1c4435;border-color:#d3e6dc;border-radius:17px}.admin-app__table :deep(th){color:#43745f}.admin-app__table :deep(td){color:#315b48}.admin-app__eyebrow{color:#188668}.admin-app__primary{background:linear-gradient(120deg,#149e7e,#09785d);color:#fff}.admin-app__section-head span{color:#638574}.admin-app__tag{background:#e6f5ed;color:#237a59;border-color:#c4e3d2}.admin-app__filters :deep(.q-field__control),.admin-app__dialog :deep(.q-field__control),.admin-app__section :deep(.q-field__control){background:#f9fffb;color:#315b49}.admin-app__filters :deep(.q-field__native),.admin-app__filters :deep(.q-field__label),.admin-app__dialog :deep(.q-field__native),.admin-app__dialog :deep(.q-field__label),.admin-app__section :deep(.q-field__native),.admin-app__section :deep(.q-field__label){color:#416c58}.admin-app__dialog{background:#f5fcf8;color:#234936;border-color:#c4e4d2;border-radius:20px}.admin-app__detail-body{color:#315b48}.admin-app__detail-body span{color:#65917b}.admin-detail-menu__item{background:linear-gradient(140deg,#fff,#eaf7ef);border-color:#c7e3d2;color:#264e3a;box-shadow:none}.admin-detail-menu__item span{color:#226d4c}.admin-detail-menu__item small{color:#70917d}.admin-detail-menu__item>.q-icon:first-child,.admin-detail-menu__arrow{color:#24976f}.admin-detail-menu__item:hover,.admin-detail-menu__item:focus-visible{background:#e2f5e8;border-color:#7bc7a1;box-shadow:0 9px 20px #144b3020}.admin-app :deep(.manager),.admin-app :deep(.portal-module){color:#214d39}.admin-app :deep(.manager h2),.admin-app :deep(.portal-module h2){color:#214d39}.admin-app :deep(.manager__table),.admin-app :deep(.portal-module__table){background:#fff;color:#2b5840;border-color:#cce4d4}.admin-app :deep(.manager__head span),.admin-app :deep(.portal-module__eyebrow){color:#278963}.admin-app :deep(.portal-module__table th),.admin-app :deep(.portal-module__table td){color:#315b49}.admin-app :deep(.portal-module__tag){background:#e6f6ec;color:#246b4b;border-color:#bedecb}.admin-app :deep(.portal-module__description){color:#416b55}
@media(max-width:700px){.admin-app__shell{padding:12px}.admin-app__panels :deep(.q-tab-panel){padding:14px}.business-header .q-toolbar{padding:0 12px;min-height:60px}.business-header .q-toolbar__title{font-size:15px}.admin-detail-menu__grid{grid-template-columns:1fr 1fr}.admin-detail-menu__item{min-height:136px;padding:14px}.admin-detail-menu__item small{font-size:10px}.admin-app__section{padding:0}}
.admin-app :deep(.license-list__item){background:#eff8f2;border-color:#b4d9c3;color:#285c3f}.admin-app :deep(.license-list__heading strong){color:#255f40}.admin-app :deep(.license-list__token){background:#e0eee5}.admin-app :deep(.license-list__token code){color:#386d4e}.admin-app :deep(.license-list__token .q-btn),.admin-app :deep(.license-list__actions .q-btn){color:#359164}.admin-app :deep(.license-list__item small){color:#73977e}
</style>





<style scoped src="../css/admin-cosmic.css"></style>
<style scoped src="../css/admin-glass.css"></style>
