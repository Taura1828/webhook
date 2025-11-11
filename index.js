const express = require('express');
const crypto = require('crypto');
const app = express();

app.use(express.raw({type: 'application/json'}));

app.post('/webhook', (req, res) => {
    const signature = req.headers['x-hub-signature-256'];
    const payload = req.body;
    const secret = 'super-secret-key';

    // Verify signature
    if (!verifyWebhookSignature(payload, signature, secret)) {
        return res.status(401).send('Unauthorized');
    }

    // Parse and process webhook data
    const data = JSON.parse(payload);
    console.log('Received webhook:', data);

    // Handle different event types
    if (data.event === 'message.ack') {
        console.log(`Message ${data.payload.receipt_type}:`, {
            chat_id: data.payload.chat_id,
            message_ids: data.payload.ids,
            description: data.payload.receipt_type_description
        });
    } else if (data.event === 'group.participants') {
        console.log(`Group ${data.payload.type} event:`, {
            chat_id: data.payload.chat_id,
            type: data.payload.type,
            affected_users: data.payload.jids
        });
        
        // Handle specific group actions
        switch (data.payload.type) {
            case 'join':
                console.log(`${data.payload.jids.length} users joined group ${data.payload.chat_id}`);
                // Auto-greet new members
                data.payload.jids.forEach(jid => {
                    console.log(`Welcome ${jid} to the group!`);
                });
                break;
            case 'leave':
                console.log(`${data.payload.jids.length} users left group ${data.payload.chat_id}`);
                // Update member database
                break;
            case 'promote':
                console.log(`${data.payload.jids.length} users promoted in group ${data.payload.chat_id}`);
                // Notify about new admins
                break;
            case 'demote':
                console.log(`${data.payload.jids.length} users demoted in group ${data.payload.chat_id}`);
                // Handle admin removal
                break;
        }
    } else if (data.action === 'message_deleted_for_me') {
        console.log('Message deleted:', data.deleted_message_id);
    } else if (data.action === 'message_revoked') {
        console.log('Message revoked:', data.revoked_message_id);
    } else if (data.message) {
        console.log('New message:', data.message.text);
    }

    res.status(200).send('OK');
});

function verifyWebhookSignature(payload, signature, secret) {
    const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(payload, 'utf8')
        .digest('hex');

    const receivedSignature = signature.replace('sha256=', '');
    return crypto.timingSafeEqual(
        Buffer.from(expectedSignature, 'hex'),
        Buffer.from(receivedSignature, 'hex')
    );
}

app.listen(3001, () => {
    console.log('Webhook server listening on port 3001');
});