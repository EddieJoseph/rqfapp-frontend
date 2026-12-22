import {baseurl} from '../config';

const configReducer = (state = {baseurl}, action) => {
    switch(action.type) {
        case "UPDATE_CONFIG":
            return {...state, ...action.config};
        default:
            return state;
    }
}

export default configReducer;
