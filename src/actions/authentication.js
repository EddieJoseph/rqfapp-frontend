import axios from 'axios';
import {UserManager, WebStorageStateStore} from 'oidc-client-ts';
import {store} from '../store'
import {authority, clientId, baseurl} from '../config'
import {installInterceptors} from './http'

const appUrl = (path) => window.location.origin + import.meta.env.BASE_URL + path
const LOGIN_MARKER = 'loginAt'

document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/"

export const userManager = new UserManager({
    authority: authority,
    client_id: clientId,
    redirect_uri: appUrl('login'),
    post_logout_redirect_uri: appUrl('logout'),
    response_type: 'code',
    scope: 'openid email profile',
    automaticSilentRenew: true,
    userStore: new WebStorageStateStore({store: window.localStorage}),
})

export function setToken(token){
    return {
        type:"SET_TOKEN",
        token:token
    }
}

export function logout(){
    return {
        type:"LOGOUT",
        token:null
    }
}

export function bearer(user){
    return "Bearer " + user.access_token
}

userManager.events.addUserLoaded((user) => {
    store.dispatch(setToken(bearer(user)))
})

userManager.events.addUserUnloaded(() => {
    store.dispatch(setToken(null))
    store.dispatch({type:"SET_USER", user:null})
})

userManager.events.addSilentRenewError((error) => {
    console.log("silent renew failed", error)
})

export function currentPath() {
    const base = import.meta.env.BASE_URL
    return '/' + window.location.pathname.slice(base.length) + window.location.search
}

export function startLogin(returnTo) {
    return userManager.signinRedirect({state: {returnTo: returnTo === undefined ? currentPath() : returnTo}})
}

export function markLogin() {
    window.sessionStorage.setItem(LOGIN_MARKER, String(Date.now()))
}

export function clearLoginMarker() {
    window.sessionStorage.removeItem(LOGIN_MARKER)
}

function getLoginAt() {
    const value = window.sessionStorage.getItem(LOGIN_MARKER)
    return value === null ? null : Number(value)
}

installInterceptors(axios, {
    baseurl: baseurl,
    getAuthHeader: () => store.getState().userData.token,
    renew: () => userManager.signinSilent(),
    startLogin: () => startLogin(),
    onRejected: () => {window.location.href = import.meta.env.BASE_URL + 'login?error=rejected'},
    getLoginAt: getLoginAt,
})

export function catchNetworkError(error) {
    console.log(error.response)
    console.log("catch network error called")
    if(error.response===undefined){
        console.log(error)
    }
}
