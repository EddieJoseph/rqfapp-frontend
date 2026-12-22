import React from 'react';

const UserSettingsUser = (props) =>{
    const {username, firstName, lastName, email} = props.user
    const name = [firstName, lastName].filter(n=>n).join(" ")
    return (
        <div className="card">
            <div className="row">
                <div className="col s12">
                    <p>
                         {username}
                    </p>
                    {name?<p>{name}</p>:null}
                    {email?<p>{email}</p>:null}
                </div>
            </div>
        </div>
    )
}

export default UserSettingsUser
