
const supabase = require('./supabaseClient');

function buildSummary(session) {
    return [
        `Interés en: ${session.tipo_proyecto || '-'}`,
        `Etapa: ${session.etapa || '-'}`,
        `Necesidad: ${session.necesidad || '-'}`,
        `Horario preferido: ${session.cita || 'pendiente'}`
    ].join('. ') + '.';
}

// Inserta el lead en Supabase. Devuelve { data, error }.
async function insertLead(session) {
    const leadData = {
        created_at: new Date().toISOString(),
        nombre: session.nombre || 'Desconocido',
        telefono: session.telefono,
        servicio_interes: session.tipo_proyecto || session.necesidad || 'General',
        etapa: session.etapa || 'No especificada',
        ubicacion: session.ubicacion || 'No especificada',
        resumen_chat: buildSummary(session),
        estado: 'Nuevo'
    };
    return supabase.from('leads').insert([leadData]).select();
}

// Completa el resumen de un lead ya guardado (por ejemplo, con el horario elegido al final).
async function updateLeadSummary(leadId, session) {
    return supabase.from('leads').update({ resumen_chat: buildSummary(session) }).eq('id', leadId);
}

const handler = async (req, res) => {
    console.log('>>> [SAVE-LEAD] Endpoint invocado');

    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        let body = req.body;
        // Ensure body is an object (Vercel sometimes passes string if content-type is missing)
        if (typeof body === 'string') {
            try {
                body = JSON.parse(body);
            } catch (e) {
                console.error('Error parsing body:', e);
            }
        }

        const session = body?.session;

        if (!session || !session.telefono) {
            return res.status(400).json({ error: 'Datos incompletos. Se requiere al menos teléfono.' });
        }

        const { data, error } = await insertLead(session);

        if (error) {
            console.error('Error Supabase:', error);
            return res.status(500).json({ error: 'Error procesando solicitud' });
        }

        return res.status(200).json({ success: true, lead: data });

    } catch (err) {
        console.error('Error interno saving lead:', err);
        return res.status(500).json({ error: 'Error interno del servidor' });
    }
};

module.exports = handler;
module.exports.insertLead = insertLead;
module.exports.updateLeadSummary = updateLeadSummary;
