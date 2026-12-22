export function createConfig(dev) {
    return {
        authority: 'https://login.eddjos.ch',
        clientId: dev ? '64cd28f0-9231-47bc-a0a8-ded672d8fd31' : '2b527037-8d1f-4169-9fbc-6c37f2bff666',
        baseurl: dev ? 'http://localhost:8082/' : 'https://rqfapp.ch/api/',
    }
}

export const {authority, clientId, baseurl} = createConfig(import.meta.env.DEV)
