import React, { Component } from 'react';
import {connect} from 'react-redux';
import axios from 'axios';

import UserSettingsUser from './UserSettingsUser'

class _UserSettings extends Component{
state={
    users:[]
}

componentDidMount(){
    const authentification={Authorization:this.props.token}
    axios.get(this.props.baseurl+'user/getall/', {headers:authentification})
    .then((response) =>{
        this.setState({users:response.data})
    }).catch((error)=>{
        console.log("An error occured")
    })
}

render(){

    const personList = this.state.users.map(u=>{
        return (<UserSettingsUser user={u} key={u.id} />)
    })

    return(
    <div className="container">
        <div className="card">
            <div className="card-content">
            <div className="card-title"><p style={this.nameStyle}>Benutzereinstellungen</p></div>
            <p>Leitpersonen werden über <a href="https://login.eddjos.ch">login.eddjos.ch</a> verwaltet. Eine neue Leitperson erscheint hier nach ihrer ersten Anmeldung.</p>
            {personList}
        </div>
    </div>
</div>)
}

}


const mapStateToProps = (state, props) => {
    return {
        baseurl: state.config.baseurl,
        token : state.userData.token,
        user: state.userData.user,
    }
}

const UserSettings = connect(mapStateToProps)(_UserSettings)
export default connect(mapStateToProps)(UserSettings)