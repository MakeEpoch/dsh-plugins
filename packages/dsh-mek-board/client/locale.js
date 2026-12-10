let getLanguage = () => globalThis.navigator?.language
export function configureLanguage(read) { getLanguage = read }
export const label = (en, zh) => getLanguage()?.startsWith('zh') ? zh : en
