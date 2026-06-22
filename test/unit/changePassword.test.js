import { it, describe, expect, vi, beforeEach } from "vitest";

vi.mock('../../src/infra/userRepository.js');
vi.mock('../../src/infra/hashPassword.js');

import * as userRepositoy from '../../src/infra/userRepository.js';
import * as hashPassword from '../../src/infra/hashPassword.js'

import { changePassword } from "../../src/services/userService.js";
import { validateEmail } from "../../src/domain/validateEmail.js";

const VALID_EMAIL = 'nuevo@example.com';

const VALID_PASSWORD = 'SecurePass1';
const HASHED_PASSWORD = '$2b$10$hashedValueSimulado';

const VALID_PASSCHANGE = 'SecurePassChange1';
const HASHED_PASSCHANGE = '$2b$10$$2a$12$75Oj8v6Ft6JiM2cjpfLzp.0rhax4aYsvRjjyufDEnERmdOI.RVlCG';

const INVALID_EMAIL = 'noexiste@example.com';
const INVALID_PASSWORD = 'INSecurePass1XXXXX';
const INVRULES_PASSWORD = 'aaaaa';

const USER = {
    id: 'uuid-generado-123', username: 'nuevo',
    email: VALID_EMAIL, password: HASHED_PASSWORD,
    createdAt: '2024-01-01T00:00:00.000Z',
};
const USERChange = {
    id: 'uuid-generado-123', username: 'nuevo',
    email: VALID_EMAIL, password: HASHED_PASSCHANGE,
    createdAt: '2024-01-01T00:00:00.000Z',
};




beforeEach(() => {
    vi.clearAllMocks();
    userRepositoy.findOne.mockResolvedValue(USER);
    hashPassword.comparePassword.mockResolvedValue(true);
    // validatePassword.validatePassword.mockResolvedValue({valid:true,errors:[]})
    hashPassword.hashPassword.mockResolvedValue(HASHED_PASSCHANGE);
    userRepositoy.updateOne.mockResolvedValue(USERChange);
})

describe('changePassword — flujo feliz (200)', () => {
    it('devuelve el usuario sin password cuando todo es correcto', async () => {
        //cambiamos el password
        const changePass = await changePassword({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: VALID_PASSCHANGE });
        expect(changePass).toHaveProperty('id');
    });
    it('llama a comparePassword con la contrasena actual en texto plano', async () => {
        const changePass = await changePassword({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: VALID_PASSCHANGE });
        const param_1 = hashPassword.comparePassword.mock.calls[0][0];
        expect(param_1).toEqual(VALID_PASSWORD);
    })

    it('llama a updateOne con el hash de la nueva contrasena', async () => {
        const changePass = await changePassword({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: VALID_PASSCHANGE });
        const param = userRepositoy.updateOne.mock.calls[0][1];
        expect(param.password).toBe(HASHED_PASSCHANGE);
    })
})

describe('changePassword — INVALID_CREDENTIALS (401)', () => {
    it('lanza 401 si el usuario no existe', async () => {
        userRepositoy.findOne.mockResolvedValue(null);
        await expect(changePassword({ email: INVALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: VALID_PASSCHANGE })).rejects.toMatchObject({
            message: 'Credenciales incorrectas',
            code: 'INVALID_CREDENTIALS',
            status: 401,
            details: []
        })
    });
    it('lanza 401 si la contrasena actual no coincide', async () => {
        hashPassword.comparePassword.mockResolvedValue(false);
        await expect(changePassword({ email: VALID_EMAIL, currentPassword: INVALID_PASSWORD, newPassword: VALID_PASSCHANGE })).rejects.toMatchObject({
            message: 'Credenciales incorrectas',
            code: 'INVALID_CREDENTIALS',
            status: 401,
            details: []
        });
    })

    describe('changePassword — VALIDATION (422)', () => {
        it('lanza 422 si la nueva contrasena es igual a la actual', async () => {
            await expect(changePassword({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: VALID_PASSWORD })).rejects.toMatchObject({
                message: 'La nueva contrasena debe ser distinta a la actual',
                code: 'VALIDATION',
                status: 422,
                details: []
            });
        });
        it('Lanza 422 si la nueva contrasena no cumple la politica', async () => {
            await expect(
                changePassword({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: INVRULES_PASSWORD })
            ).rejects.toMatchObject({
                message: 'La nueva contrasenña no cumple con los criterios minimos',
                code: 'VALIDATION',
                status: 422,
            });
        });
        it('el error 422 por politica incluye details con los mensajes de reglas incumplidas', async () => {
            await expect(
                changePassword({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: INVRULES_PASSWORD })
            ).rejects.toMatchObject({
                message: 'La nueva contrasenña no cumple con los criterios minimos',
                code: 'VALIDATION',
                status: 422,
                details:[
                    'Debe tener al menos 8 caracteres','Debe contener al menos una letra mayúscula','Debe contener al menos un número'
                ]
            });
        })
    })

});