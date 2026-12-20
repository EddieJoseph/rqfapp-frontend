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

  getCookie(cname) {
    var name = cname + "=";
    var decodedCookie = decodeURIComponent(document.cookie);
    var ca = decodedCookie.split(';');
    for(var i = 0; i <ca.length; i++) {
      var c = ca[i];
      while (c.charAt(0) === ' ') {
        c = c.substring(1);
      }
      if (c.indexOf(name) === 0) {
        return c.substring(name.length, c.length);
      }
    }
    return "";
  }

  componentDidMount(){
    //var foundBaseurl = window.location.href.split(":")[0]+"://" + window.location.host.split(":")[0]+":8082/"
    var foundBaseurl = 'https://rqfapp.ch/api/'
    console.log('baseurl',foundBaseurl)
    console.log('base path',import.meta.env.BASE_URL)
    this.props.dispatch({type:"UPDATE_CONFIG",config:{baseurl:foundBaseurl}})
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
              <Route path='/' element={<RoutedHome/>}/>
              <Route path='/login' element={<RoutedLogin/>}/>
              <Route path='/logout' element={<RoutedLogout/>}/>
              <Route path="/post/:post_id" element={<RoutedPost/>}/>
              <Route path="/person/:person_id" element={<RoutedPerson/>}/>
              <Route path='/settings' element={<Settings/>}/>
              <Route path='/usersettings' element={<UserSettings/>}/>
              <Route path='/personsettings' element={<PersonSettings/>}/>
              <Route path='/groupsettings' element={<GroupSettings/>}/>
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
