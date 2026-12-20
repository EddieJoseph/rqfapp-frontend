import React from 'react';
import {useNavigate, useParams, useLocation} from 'react-router';

export default function withRouter(Component) {
    function WithRouter(props) {
        const navigate = useNavigate();
        const params = useParams();
        const location = useLocation();
        const history = {push: (path) => navigate(path)};
        return <Component {...props} history={history} match={{params}} location={location}/>;
    }
    return WithRouter;
}
