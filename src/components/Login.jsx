import React, { Component } from 'react';
import {userManager, startLogin, markLogin, clearLoginMarker} from '../actions/authentication'
import LoadingAnimation from './LoadingAnimation'

let callbackPromise = null

class Login extends Component{
state={
    error:null
}

componentDidMount(){
    const params = new URLSearchParams(this.props.location.search)
    if(params.has("error")){
        this.setState({error:params.get("error")})
    } else if(params.has("code") && params.has("state")){
        this.handleCallback()
    } else {
        userManager.getUser().then(user=>{
            if(user!==null && !user.expired){
                this.props.history.push('/')
            } else {
                startLogin('/')
            }
        })
    }
}

handleCallback(){
    if(callbackPromise===null){
        callbackPromise = userManager.signinRedirectCallback()
    }
    callbackPromise.then(user=>{
        markLogin()
        const returnTo = user.state && user.state.returnTo ? user.state.returnTo : '/'
        this.props.history.push(returnTo)
    }).catch(error=>{
        console.log(error)
        this.setState({error:"callback"})
    })
}

handleRetry=()=>{
    clearLoginMarker()
    startLogin('/')
}

errorText(){
    if(this.state.error==="rejected"){
        return "Der Server hat die Anmeldung abgelehnt."
    }
    if(this.state.error==="access_denied"){
        return "Der Zugriff wurde verweigert."
    }
    return "Die Anmeldung ist fehlgeschlagen."
}

render(){
    if(this.state.error!==null){
        return (
            <div>
                <div className="container">
                    <h4 className="center">Login</h4>
                    <p>{this.errorText()}</p>
                    <button className="waves-effect waves-light btn" onClick={this.handleRetry}>Erneut anmelden</button>
                </div>
            </div>
        )
    }
    return (
        <div className="fullScreen-preloader">
            <LoadingAnimation text={"Anmeldung läuft..."}/>
        </div>
    )
}
}

export default Login
