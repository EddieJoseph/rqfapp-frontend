import React, { Component } from 'react';
import Navbar from './components/Navbar';
import {BrowserRouter, Route, Routes} from 'react-router';
import withRouter from './withRouter';
import Home from './components/Home';
import Login from './components/Login'
import Logout from './components/Logout'
import Post from './components/PersonTile'
import Person from './components/Person'
import {connect} from 'react-redux';
import RequireAuth from './components/RequireAuth';
import Settings from './components/Settings';
import UserSettings from './components/UserSettings';
import PersonSettings from './components/PersonSettings';
import GroupSettings from './components/GroupSettings';

import '@materializecss/materialize/dist/css/materialize.min.css';
import 'material-design-icons/iconfont/material-icons.css'
import Materialize from '@materializecss/materialize/dist/js/materialize.min.js';

const M = Materialize || window.M;

const RoutedHome = withRouter(Home);
const RoutedLogin = withRouter(Login);
const RoutedLogout = withRouter(Logout);
const RoutedPost = withRouter(Post);
const RoutedPerson = withRouter(Person);

class App extends Component {

  componentDidMount(){
    if(this.props.person!=null){
      document.title = this.props.person.nickname
    } else {
      document.title = "Qualitool"
    }
    var elem = document.querySelector('.sidenav');
    new M.Sidenav(elem);
  }

  componentDidUpdate(prevProps) {
    if(this.props.person!=null){
      document.title = this.props.person.nickname
    } else {
      document.title = "Qualitool"
    }
  }

  render() {

      /*var basename = ''
      if(window.location.host.split(":")[0]===localhost){
        basename ='/'
      } else {
        basename ='/app'
      }*/

      return (
        <BrowserRouter basename={"/app"}>
          <div className="App">
            <Navbar/>
            <Routes>
              {/* the keys remount the guard, so the session is checked on every route change */}
              <Route path='/' element={<RequireAuth key="home"><RoutedHome/></RequireAuth>}/>
              <Route path='/login' element={<RoutedLogin/>}/>
              <Route path='/logout' element={<RoutedLogout/>}/>
              <Route path="/post/:post_id" element={<RequireAuth key="post"><RoutedPost/></RequireAuth>}/>
              <Route path="/person/:person_id" element={<RequireAuth key="person"><RoutedPerson/></RequireAuth>}/>
              <Route path='/settings' element={<RequireAuth key="settings"><Settings/></RequireAuth>}/>
              <Route path='/usersettings' element={<RequireAuth key="usersettings"><UserSettings/></RequireAuth>}/>
              <Route path='/personsettings' element={<RequireAuth key="personsettings"><PersonSettings/></RequireAuth>}/>
              <Route path='/groupsettings' element={<RequireAuth key="groupsettings"><GroupSettings/></RequireAuth>}/>
            </Routes>
          </div>
        </BrowserRouter>
      );
    }

  }

const mapStateToProps = (state, props) => {
  if(state.person.currentPerson!= null){
    return{person: state.person.all.filter(p=>{return p.id === state.person.currentPerson})[0]}
  }
  return {person:null}
}

export default connect(mapStateToProps)(App);
