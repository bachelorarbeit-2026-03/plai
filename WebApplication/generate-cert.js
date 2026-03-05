import selfsigned from 'selfsigned';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const certDir = path.join(__dirname, 'cert');

// Create a cert directory if it doesn't exist
if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir);
    console.log('Created cert directory');
}

console.log('Generating self-signed certificate...\n');

// Generate certificate
const attrs = [{ name: 'commonName', value: 'localhost' }];
const options = {
    days: 365,
    keySize: 2048,
    algorithm: 'sha256',
    extensions: [
        {
            name: 'subjectAltName',
            altNames: [
                { type: 2, value: 'localhost' },
                { type: 7, ip: '127.0.0.1' },
                { type: 7, ip: '0.0.0.0' },
                { type: 7, ip: '10.127.0.21' }
            ]
        }
    ]
};

const certData = selfsigned.generate(attrs, options);

// Save certificate and key
const certPath = path.join(certDir, 'cert.pem');
const keyPath = path.join(certDir, 'key.pem');

fs.writeFileSync(certPath, certData.cert);
fs.writeFileSync(keyPath, certData.private);

console.log('Certificate generated successfully!\n');
console.log('Files created:');
console.log(`   ${certPath}`);
console.log(`   ${keyPath}\n`);
console.log('Now run: npm start\n');
console.log('Note: The browser will show a security warning.');
console.log('    This is normal for self-signed certificates.');
