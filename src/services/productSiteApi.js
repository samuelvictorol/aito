import axios from 'axios'
import { api } from '../boot/axios'

const onAitoIA = ['https://aitoia.app', 'https://www.aitoia.app'].includes(globalThis.location?.origin)

// Renewal and update sessions use the site's origin on AitoIA so browsers
// can keep their secure cookies without allowing third-party cookies.
export const productSiteApi = onAitoIA ? axios.create({ baseURL: globalThis.location.origin, withCredentials: true }) : api
