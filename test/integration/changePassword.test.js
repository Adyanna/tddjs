import { it, expect, describe, beforeEach } from "vitest";
import request from "supertest";

import app from "../../src/app";
import { reset } from "../../src/infra/fakeDb";

const VALID_EMAIL = 'nuevo.usuario@test.env';
const VALID_PASSWORD = 'Password1';
const VALID_PASSCHANGE = 'SecurePassChange1';
const INVALID_PASSWORD = 'InvalidPassw';
const INVALID_PASSCHANGE = 'asasa'

async function loginUser(email, password) {
    return request(app)
        .post('/login')
        .send({ email, password });
}

async function changePass(email, currentPassword, newPassword) {
    return request(app)
        .post('/change-password')
        .send({ email, currentPassword, newPassword });

}


beforeEach(async () => {
    await reset();
    await request(app).post('/register').send({ email: VALID_EMAIL, password: VALID_PASSWORD });
});


describe('POST /change-password — flujo feliz', () => {

    it('devuelve 200 con el usuario sin password (CA1)', async () => {
        const resp = await request(app)
            .post('/change-password')
            .send({ email: VALID_EMAIL, currentPassword: VALID_PASSWORD, newPassword: VALID_PASSCHANGE });
        expect(resp.status).toBe(200);
    })

    it('tras el cambio, el login funciona con la nueva contrasena (CA5)', async () => {
        const respc = await changePass(VALID_EMAIL, VALID_PASSWORD, VALID_PASSCHANGE)
        expect(respc.status).toBe(200);
        const resp = await loginUser(VALID_EMAIL, VALID_PASSCHANGE);
        expect(resp.status).toBe(200);
    })

    it('tras el cambio, el login falla con la contrasena vieja (CA5)', async () => {
        const respc = await changePass(VALID_EMAIL, VALID_PASSWORD, VALID_PASSCHANGE)
        expect(respc.status).toBe(200);
        const resp = await loginUser(VALID_EMAIL, VALID_PASSWORD);
        expect(resp.status).not.toBe(200);
    })

})

describe('POST /change-password — errores', () => {

    it('devuelve 401 si la contrasena actual es incorrecta (CA2)', async () => {
        const resp = await changePass(VALID_EMAIL, INVALID_PASSWORD, VALID_PASSCHANGE)
        expect(resp.status).toEqual(401);
        expect(resp.body).toHaveProperty('error')
    })
    it('devuelve 422 si la nueva contrasena no cumple la politica (CA3)', async () => {
        const resp = await changePass(VALID_EMAIL, VALID_PASSWORD, INVALID_PASSCHANGE)
        expect(resp.status).toEqual(422);
        expect(resp.body).toHaveProperty('error');
    })

    it('devuelve 422 si la nueva contrasena es igual a la actual (CA4)', async () => {
        const resp = await changePass(VALID_EMAIL, VALID_PASSWORD, VALID_PASSWORD)
        expect(resp.status).toEqual(422);
        expect(resp.body).toHaveProperty('error');
    })
})