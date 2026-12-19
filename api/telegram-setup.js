/**
 * Endpoint temporal de un solo uso para diagnosticar y registrar el webhook
 * de Telegram. Usa TELEGRAM_BOT_TOKEN directamente desde las variables de
 * entorno de Vercel (nunca lo expone en la respuesta). Protegido por
 * TELEGRAM_SETUP_KEY para que solo quien la conozca pueda llamarlo.
 *
 * Borrar este archivo (y la variable TELEGRAM_SETUP_KEY) una vez confirmado
 * que el webhook quedó registrado correctamente.
 */
export default async function handler(req, res) {
    const setupKey = req.headers['x-setup-key'];
    if (!process.env.TELEGRAM_SETUP_KEY || setupKey !== process.env.TELEGRAM_SETUP_KEY) {
        return res.status(403).json({ error: 'No autorizado' });
    }

    const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    if (!TELEGRAM_BOT_TOKEN) {
        return res.status(500).json({ error: 'TELEGRAM_BOT_TOKEN no está configurado' });
    }

    const action = req.query.action || 'info';
    const apiBase = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

    try {
        if (action === 'set') {
            const webhookUrl = `https://${req.headers.host}/api/telegram-webhook`;
            const body = { url: webhookUrl };
            if (process.env.TELEGRAM_SECRET_TOKEN) {
                body.secret_token = process.env.TELEGRAM_SECRET_TOKEN;
            }
            const setResp = await fetch(`${apiBase}/setWebhook`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const setData = await setResp.json();
            return res.status(200).json({ action: 'set', webhookUrl, result: setData });
        }

        const infoResp = await fetch(`${apiBase}/getWebhookInfo`);
        const infoData = await infoResp.json();
        return res.status(200).json({ action: 'info', result: infoData });
    } catch (error) {
        return res.status(500).json({ error: error.message || String(error) });
    }
}
