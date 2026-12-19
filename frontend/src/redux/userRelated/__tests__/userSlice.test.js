import { userReducer, authRequest, underControl, stuffAdded, authSuccess, authFailed, authError, authLogout, doneSuccess, getDeleteSuccess, getRequest, getFailed, getError, toggleDarkMode } from '../userSlice';

describe('userSlice reducer', () => {
    let initialState;

    beforeEach(() => {
        localStorage.clear();
        initialState = {
            status: 'idle',
            userDetails: [],
            tempDetails: [],
            loading: false,
            currentUser: null,
            currentRole: null,
            error: null,
            response: null,
            darkMode: true
        };
    });

    it('should return the initial state', () => {
        expect(userReducer(undefined, { type: undefined })).toEqual(initialState);
    });

    it('should handle authRequest', () => {
        const actual = userReducer(initialState, authRequest());
        expect(actual.status).toEqual('loading');
    });

    it('should handle underControl', () => {
        const state = { ...initialState, status: 'failed', response: 'some error' };
        const actual = userReducer(state, underControl());
        expect(actual.status).toEqual('idle');
        expect(actual.response).toEqual(null);
    });

    it('should handle stuffAdded', () => {
        const payload = { id: 1 };
        const actual = userReducer(initialState, stuffAdded(payload));
        expect(actual.status).toEqual('added');
        expect(actual.tempDetails).toEqual(payload);
        expect(actual.response).toEqual(null);
        expect(actual.error).toEqual(null);
    });

    it('should handle authSuccess and set localstorage', () => {
        const user = { name: 'Admin', role: 'Admin' };
        const actual = userReducer(initialState, authSuccess(user));
        expect(actual.status).toEqual('success');
        expect(actual.currentUser).toEqual(user);
        expect(actual.currentRole).toEqual('Admin');
        expect(JSON.parse(localStorage.getItem('user'))).toEqual(user);
    });

    it('should handle authFailed', () => {
        const actual = userReducer(initialState, authFailed('Invalid credentials'));
        expect(actual.status).toEqual('failed');
        expect(actual.response).toEqual('Invalid credentials');
    });

    it('should handle authError', () => {
        const actual = userReducer(initialState, authError('Server error'));
        expect(actual.status).toEqual('error');
        expect(actual.error).toEqual('Server error');
    });

    it('should handle authLogout and remove localstorage', () => {
        localStorage.setItem('user', JSON.stringify({ name: 'Admin' }));
        const state = { ...initialState, currentUser: { name: 'Admin' }, currentRole: 'Admin', status: 'success' };
        const actual = userReducer(state, authLogout());
        expect(actual.currentUser).toEqual(null);
        expect(actual.currentRole).toEqual(null);
        expect(actual.status).toEqual('idle');
        expect(localStorage.getItem('user')).toEqual(null);
    });

    it('should handle doneSuccess', () => {
        const payload = [{ id: 1 }];
        const state = { ...initialState, loading: true };
        const actual = userReducer(state, doneSuccess(payload));
        expect(actual.userDetails).toEqual(payload);
        expect(actual.loading).toEqual(false);
        expect(actual.error).toEqual(null);
        expect(actual.response).toEqual(null);
    });

    it('should handle getDeleteSuccess', () => {
        const state = { ...initialState, loading: true };
        const actual = userReducer(state, getDeleteSuccess());
        expect(actual.loading).toEqual(false);
        expect(actual.error).toEqual(null);
        expect(actual.response).toEqual(null);
    });

    it('should handle getRequest', () => {
        const actual = userReducer(initialState, getRequest());
        expect(actual.loading).toEqual(true);
    });

    it('should handle getFailed', () => {
        const actual = userReducer(initialState, getFailed('Failed message'));
        expect(actual.response).toEqual('Failed message');
        expect(actual.loading).toEqual(false);
        expect(actual.error).toEqual(null);
    });

    it('should handle getError', () => {
        const actual = userReducer(initialState, getError('Error message'));
        expect(actual.loading).toEqual(false);
        expect(actual.error).toEqual('Error message');
    });

    it('should handle toggleDarkMode', () => {
        const actual = userReducer(initialState, toggleDarkMode());
        expect(actual.darkMode).toEqual(false);
        const actualAgain = userReducer(actual, toggleDarkMode());
        expect(actualAgain.darkMode).toEqual(true);
    });
});
