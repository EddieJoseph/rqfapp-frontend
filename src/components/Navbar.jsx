import React from 'react';
import {Link, NavLink} from 'react-router'
import {connect} from 'react-redux';

const Navbar = (props) =>{
    const {user}=props
    const links = user!=null ? [
        <li key="greeting"><div className="usernamenav">{"Willkommen "+user.username+"!"}</div></li>,
        <li key="home"><Link to="/">Übersicht</Link></li>,
        <li key="settings"><NavLink to="/settings">Einstellungen</NavLink></li>,
        <li key="logout"><NavLink to="/logout">Logout</NavLink></li>
    ] : [
        <li key="login"><NavLink to="/login">Login</NavLink></li>
    ]
    return (
        <div>
    <div className="navbar-fixed">
        <nav className="nav-wrapper blue-grey lighten-3">
            <div className="container">
                <Link className="brand-logo" to="/">Qualitool</Link>
                <ul className="right hide-on-med-and-down">
                {links}
                </ul>
                <a href="#" className="right" data-target="mobile-demo" className="sidenav-trigger"><i className="material-icons">menu</i></a>
            </div>
        </nav>
    </div>
    <ul className="sidenav" id="mobile-demo">
                {links}
            </ul>
    </div>
    )
}

function mapStateToProps (state) {
    return {
        user: state.userData.user
    }
}

export default connect(mapStateToProps)(Navbar)
