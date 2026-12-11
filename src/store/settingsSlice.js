import { createSlice } from '@reduxjs/toolkit';

// biometricLock : null tant que la préférence n'est pas lue dans le SecureStore
const settingsSlice = createSlice({
    name: 'settings',
    initialState: {
        biometricLock: null,
    },
    reducers: {
        setBiometricLock: (state, action) => {
            state.biometricLock = action.payload;
        },
    },
});

export const { setBiometricLock } = settingsSlice.actions;

export const selectBiometricLock = (state) => state.settings.biometricLock;

export default settingsSlice.reducer;
