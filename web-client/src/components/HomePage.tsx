import React, { useState, useEffect, useRef } from 'react';
import { Button, Form, InputGroup, Row, Col, Alert } from 'react-bootstrap';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';

const generateTableId = () => {
  const adjectives = ['blue', 'green', 'red', 'happy', 'fast', 'silent', 'witty', 'brave'];
  const nouns = ['river', 'mountain', 'ocean', 'tiger', 'eagle', 'comet', 'forest', 'star'];
  const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
  const randomNumber = Math.floor(10 + Math.random() * 90);
  return `${randomAdjective}-${randomNoun}-${randomNumber}`;
};

interface HomePageProps {
  goToHostPage: (tableId: string) => void;
  goToGuestPage: (tableId: string) => void;
}

const HomePage: React.FC<HomePageProps> = ({ goToHostPage, goToGuestPage }) => {
  const [joinId, setJoinId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    if (isScanning) {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      scanner.start(
        { facingMode: 'environment' }, 
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          goToGuestPage(decodedText);
          stopScanning();
        },
        () => {}
      ).catch(err => console.error('QR Scanner Error:', err));
    } 

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(err => console.error('Error stopping scanner:', err));
      }
    };
  }, [isScanning, goToGuestPage]);

  const stopScanning = () => {
    if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().then(() => setIsScanning(false)).catch(err => console.error('Error stopping scanner:', err));
    } else {
        setIsScanning(false);
    }
  }

  const handleHost = () => {
    const newTableId = generateTableId();
    goToHostPage(newTableId);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinId.trim()) {
      goToGuestPage(joinId.trim());
    }
  };

  return (
    <Row className="justify-content-md-center">
      <Col md={6}>
        <div className="p-4 border rounded-3 mb-4">
          <h2>Host a New Table</h2>
          <p>Create a new, private table and add files to share.</p>
          <Button onClick={handleHost} variant="primary" size="lg" className="w-100">Host a Table</Button>
        </div>
        <div className="p-4 border rounded-3">
          <h2>Join an Existing Table</h2>
          <p>Enter a table code or scan a QR code to connect.</p>
          <Form onSubmit={handleJoin}>
            <InputGroup>
              <Form.Control
                type="text"
                placeholder="e.g., blue-river-7"
                value={joinId}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setJoinId(e.target.value)}
                aria-label="Table Code"
              />
              <Button type="submit" variant="outline-secondary">Join</Button>
            </InputGroup>
          </Form>
          <hr />
          {isScanning ? (
            <div>
              <div id="qr-reader" style={{ width: '100%' }}></div>
              <Button variant="danger" onClick={stopScanning} className="w-100 mt-2">Cancel Scan</Button>
            </div>
          ) : (
            <Button variant="info" onClick={() => setIsScanning(true)} className="w-100">Scan QR Code</Button>
          )}
        </div>
      </Col>
    </Row>
  );
};

export default HomePage;