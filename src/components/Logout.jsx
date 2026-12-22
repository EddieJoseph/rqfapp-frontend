import React, { Component } from 'react';
import {connect} from 'react-redux';
import {logout, userManager, startLogin, clearLoginMarker} from '../actions/authentication'

class Logout extends Component{
    state={
        loggedOut:false
    }

componentDidMount(){
    userManager.getUser().then(user=>{
        if(user!==null){
            this.props.logoutUser()
            clearLoginMarker()
            userManager.signoutRedirect()
        } else {
            this.setState({loggedOut:true})
        }
    })
}

handleLogin=()=>{
    startLogin('/')
}

render(){
    return (
        <div>
            <div className="container">
                <h4 className="center">Logout</h4>
                {this.state.loggedOut?
                    <div>
                        <p>Erfolgreich Ausgeloggt.</p>
                        <button className="waves-effect waves-light btn" onClick={this.handleLogin}>Erneut anmelden</button>
                    </div>
                :null}
            </div>
        </div>
    )
}
}

function mapDispatchToProps(dispatch, props) {
return {
    logoutUser: () =>{dispatch(logout())}
}
}

export default  connect(null, mapDispatchToProps)(Logout)
