import {describe, expect, it} from 'vitest';
import {createConfig} from './config';

describe('config', () => {
    it('uses rqfapp-dev and the local backend in dev mode', () => {
        expect(createConfig(true)).toEqual({
            authority: 'https://login.eddjos.ch',
            clientId: '64cd28f0-9231-47bc-a0a8-ded672d8fd31',
            baseurl: 'http://localhost:8082/',
        })
    })

    it('uses rqfapp and the production backend in production mode', () => {
        expect(createConfig(false)).toEqual({
            authority: 'https://login.eddjos.ch',
            clientId: '2b527037-8d1f-4169-9fbc-6c37f2bff666',
            baseurl: 'https://rqfapp.ch/api/',
        })
    })
})
