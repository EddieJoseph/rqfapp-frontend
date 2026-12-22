import {afterEach, describe, expect, it, vi} from 'vitest';
import axios, {AxiosError} from 'axios';
import {installInterceptors} from './http';

const BASE = 'http://backend/'

function makeClient(responder, depsOverride = {}) {
    const calls = []
    const adapter = (config) => {
        calls.push({url: config.url, auth: config.headers.Authorization, at: Date.now()})
        const status = responder(calls.length, config)
        const response = {data: {}, status, statusText: '', headers: {}, config}
        if (status >= 400) {
            return Promise.reject(new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response))
        }
        return Promise.resolve(response)
    }
    const instance = axios.create({adapter})
    const deps = {
        baseurl: BASE,
        getAuthHeader: () => 'Bearer current',
        renew: vi.fn(() => Promise.resolve({})),
        startLogin: vi.fn(),
        onRejected: vi.fn(),
        getLoginAt: () => null,
        ...depsOverride,
    }
    installInterceptors(instance, deps)
    return {instance, calls, deps}
}

describe('http interceptors', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('sets the header only for backend requests', async () => {
        const {instance, calls} = makeClient(() => 200)
        await instance.get(BASE + 'user/')
        await instance.get('https://other.example/x')
        expect(calls[0].auth).toBe('Bearer current')
        expect(calls[1].auth).toBeUndefined()
    })

    it('renews once on 401 and repeats the request', async () => {
        let token = 'Bearer old'
        const {instance, calls, deps} = makeClient((n) => n === 1 ? 401 : 200, {
            getAuthHeader: () => token,
            renew: vi.fn(() => {token = 'Bearer new'; return Promise.resolve({})}),
        })
        const response = await instance.get(BASE + 'user/')
        expect(response.status).toBe(200)
        expect(deps.renew).toHaveBeenCalledTimes(1)
        expect(calls.map(c => c.auth)).toEqual(['Bearer old', 'Bearer new'])
        expect(deps.startLogin).not.toHaveBeenCalled()
    })

    it('shares one renewal between parallel 401s', async () => {
        const seen = new Set()
        const {instance, deps} = makeClient((n, config) => {
            if (seen.has(config.url)) {
                return 200
            }
            seen.add(config.url)
            return 401
        })
        await Promise.all([instance.get(BASE + 'a'), instance.get(BASE + 'b'), instance.get(BASE + 'c')])
        expect(deps.renew).toHaveBeenCalledTimes(1)
    })

    it('starts the login when the renewal fails or the repeat gets 401', async () => {
        const failing = makeClient(() => 401, {renew: vi.fn(() => Promise.reject(new Error('no')))})
        await expect(failing.instance.get(BASE + 'x')).rejects.toBeTruthy()
        expect(failing.deps.startLogin).toHaveBeenCalledTimes(1)

        const repeated = makeClient(() => 401)
        await expect(repeated.instance.get(BASE + 'x')).rejects.toBeTruthy()
        expect(repeated.calls).toHaveLength(2)
        expect(repeated.deps.startLogin).toHaveBeenCalledTimes(1)
    })

    it('goes to the rejected page for a 401 within 60 s after login', async () => {
        const {instance, deps, calls} = makeClient(() => 401, {getLoginAt: () => Date.now() - 5000})
        await expect(instance.get(BASE + 'x')).rejects.toBeTruthy()
        expect(deps.onRejected).toHaveBeenCalledTimes(1)
        expect(deps.startLogin).not.toHaveBeenCalled()
        expect(deps.renew).not.toHaveBeenCalled()
        expect(calls).toHaveLength(1)
    })

    it('repeats a 503 up to 3 times at least 2 s apart', async () => {
        vi.useFakeTimers()
        const {instance, calls} = makeClient(() => 503)
        const result = instance.get(BASE + 'x').catch(e => e)
        await vi.advanceTimersByTimeAsync(10000)
        const error = await result
        expect(error.response.status).toBe(503)
        expect(calls).toHaveLength(4)
        for (let i = 1; i < calls.length; i++) {
            expect(calls[i].at - calls[i - 1].at).toBeGreaterThanOrEqual(2000)
        }
    })
})
