export const LOGIN_GUARD_MS = 60 * 1000
export const RETRY_503_MAX = 3
export const RETRY_503_DELAY_MS = 2000

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

export function installInterceptors(instance, deps) {
    const {baseurl, getAuthHeader, renew, startLogin, onRejected, getLoginAt, now = Date.now} = deps
    let renewal = null

    const isBackendRequest = (config) => config && typeof config.url === 'string' && config.url.startsWith(baseurl)

    const sharedRenew = () => {
        if (renewal === null) {
            renewal = Promise.resolve().then(renew).finally(() => {renewal = null})
        }
        return renewal
    }

    const requestId = instance.interceptors.request.use((config) => {
        if (isBackendRequest(config)) {
            const header = getAuthHeader()
            if (header) {
                config.headers.Authorization = header
            }
        }
        return config
    })

    const responseId = instance.interceptors.response.use(undefined, async (error) => {
        const config = error.config
        const status = error.response && error.response.status
        if (!isBackendRequest(config)) {
            return Promise.reject(error)
        }

        if (status === 503) {
            const count = config.retry503Count || 0
            if (count < RETRY_503_MAX) {
                config.retry503Count = count + 1
                await sleep(RETRY_503_DELAY_MS)
                return instance.request(config)
            }
            return Promise.reject(error)
        }

        if (status === 401) {
            const loginAt = getLoginAt()
            if (loginAt !== null && now() - loginAt < LOGIN_GUARD_MS) {
                onRejected()
                return Promise.reject(error)
            }
            if (!config.renewTried) {
                config.renewTried = true
                try {
                    await sharedRenew()
                } catch {
                    startLogin()
                    return Promise.reject(error)
                }
                return instance.request(config)
            }
            startLogin()
        }
        return Promise.reject(error)
    })

    return () => {
        instance.interceptors.request.eject(requestId)
        instance.interceptors.response.eject(responseId)
    }
}
