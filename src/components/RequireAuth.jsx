import React, {useEffect, useState} from 'react';
import {useLocation} from 'react-router';
import {useDispatch, useSelector} from 'react-redux';
import {userManager, startLogin, setToken, bearer} from '../actions/authentication'
import {loadUser} from '../actions/user'
import LoadingAnimation from './LoadingAnimation'

const RequireAuth = ({children}) => {
    const location = useLocation()
    const dispatch = useDispatch()
    const baseurl = useSelector(state => state.config.baseurl)
    const currentUser = useSelector(state => state.userData.user)
    const [ready, setReady] = useState(false)

    useEffect(() => {
        let cancelled = false
        const returnTo = location.pathname + location.search

        const decide = async () => {
            let user = await userManager.getUser()
            if (user !== null && user.expired) {
                try {
                    user = user.refresh_token ? await userManager.signinSilent() : null
                } catch {
                    user = null
                }
            }
            if (cancelled) {
                return
            }
            if (user === null || user.expired) {
                startLogin(returnTo)
                return
            }
            dispatch(setToken(bearer(user)))
            if (currentUser === null) {
                try {
                    await loadUser(baseurl, bearer(user))
                } catch (error) {
                    console.log(error)
                }
            }
            if (!cancelled) {
                setReady(true)
            }
        }
        decide()
        return () => {cancelled = true}
    }, [])

    if (!ready) {
        return (
            <div className="fullScreen-preloader">
                <LoadingAnimation text={"Anmeldung wird geprüft..."}/>
            </div>
        )
    }
    return children
}

export default RequireAuth
