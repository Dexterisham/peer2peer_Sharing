import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, Spinner, Alert, ListGroup, Form } from 'react-bootstrap';
import { QRCodeSVG as QRCode } from 'qrcode.react';
import { usePeer } from '../hooks/usePeer';

interface HostPageProps {
  tableId: string;
  onExit: () => void;
}

const HostPage: React.FC<HostPageProps> = ({ tableId, onExit }) => {
  const { isConnected, hostTable, shareFiles, shareText } = usePeer();
  const [sharedFiles, setSharedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tableId) {
      hostTable(tableId);
    }
  }, [tableId, hostTable]);

  useEffect(() => {
    if (isConnected && sharedFiles.length > 0) {
      shareFiles(sharedFiles);
    }
  }, [isConnected, sharedFiles, shareFiles]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setSharedFiles(prevFiles => [...prevFiles, ...Array.from(event.target.files!)]);
    }
  };

  const handleAddFilesClick = () => {
    fileInputRef.current?.click();
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    shareText(event.target.value);
  };

  return (
    <div>
      <input type="file" multiple ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
      <Button variant="secondary" onClick={onExit} className="mb-3">End Session</Button>
      <h2>You are hosting table:</h2>
      <p>Other users can join using the code or QR code below.</p>
      
      <div className="text-center p-3 my-3 bg-light rounded">
        <h3 className="mb-2">{tableId}</h3>
        <QRCode value={tableId} size={128} />
      </div>

      {isConnected ? (
        <Alert variant="success">A guest has connected!</Alert>
      ) : (
        <Alert variant="info">
          <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
          <span className="ms-2">Waiting for a guest to join...</span>
        </Alert>
      )}

      <Card className="mt-4">
        <Card.Header>Shared Text</Card.Header>
        <Card.Body>
          <Form.Control
            as="textarea"
            rows={4}
            placeholder="Paste text here to share it with the guest."
            onChange={handleTextChange}
            disabled={!isConnected}
          />
        </Card.Body>
      </Card>

      <Card className="mt-4">
        <Card.Header className="d-flex justify-content-between align-items-center">
          Files on the Table
          <Button variant="primary" disabled={!isConnected} onClick={handleAddFilesClick}>
            Add Files
          </Button>
        </Card.Header>
        <ListGroup variant="flush">
          {sharedFiles.length === 0 ? (
            <ListGroup.Item className="text-muted">No files shared yet.</ListGroup.Item>
          ) : (
            sharedFiles.map((file, index) => (
              <ListGroup.Item key={index}>
                {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </ListGroup.Item>
            ))
          )}
        </ListGroup>
      </Card>
    </div>
  );
};

export default HostPage;