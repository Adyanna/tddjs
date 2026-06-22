import { test, expect } from "@playwright/test";


function getUniqueEmail() {
    const time = Date.now();
    return `email.fake.${time}@example.com`
}

const VALID_EMAIL = getUniqueEmail();

const VALID_PASSWORD = 'Password1';
const VALID_PASSCHANGE = 'SecurePassChange1';

test.beforeAll(async ({ request }) => {
    const resp = await request.post('/register', {
        data: {
            email: VALID_EMAIL,
            password: VALID_PASSWORD
        }
    });
    //console.log('RESPUESTA', resp.status());
    const body = await resp.json();
    //console.log("BODY ", body);
})

// TODO: test 'flujo feliz: navegar a /change-password, rellenar y ver mensaje de exito'
//   - page.goto('/change-password')
//   - rellenar #email, #currentPassword, #newPassword con valores validos
//   - click en boton de envio
//   - expect(page.locator('#result')).toContainText('...') // algun texto de exito

test.describe('flujo feliz: navegar a /change-password, rellenar y ver mensaje de exito', () => {
    test('rellenar el formulario y ver mensaje de éxito', async ({ page }) => {
        await page.goto('/change-password');
        await expect(page).toHaveTitle(/Modificacion/);

        //llenamos
        console.log('EMAIL: ', VALID_EMAIL)
        await page.fill('#email', VALID_EMAIL);
        await page.fill('#currentPassword', VALID_PASSWORD);
        await page.fill('#newPassword', VALID_PASSCHANGE);

        //enviamos
        await page.click('button[type="submit"]');

        page.on('console', msg => {
            console.log('BROWSER LOG:', msg.text());
        });

        //Assert
        await expect(page.locator('#result')).toContainText('Modificacion exitosa');

    })

})
