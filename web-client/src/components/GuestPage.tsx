import React, { useEffect, useState } from 'react';
import { Button, Card, ListGroup, Spinner, Alert, Form } from 'react-bootstrap';
import { usePeer } from '../hooks/usePeer';

interface GuestPageProps {
  tableId: string;
  onExit: () => void;
}

const GuestPage: React.FC<GuestPageProps> = ({ tableId, onExit }) => {
  const { isConnected, files, sharedText, joinTable, requestFile } = usePeer();
  const [downloadingFiles, setDownloadingFiles] = useState<Record<string, number>>({});

  useEffect(() => {
    if (tableId) {
      joinTable(tableId);
    }
  }, [tableId, joinTable]);

  const handleDownload = (fileName: string) => {
    requestFile(fileName);
    setDownloadingFiles(prev => ({ ...prev, [fileName]: 0 })); 
  };

  const renderFileList = () => {
    if (!isConnected && files.length === 0) {
      return (
        <Alert variant="info">
          <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
          <span className="ms-2">Attempting to connect to host...</span>
        </Alert>
      );
    }

    if (files.length === 0) {
      return <ListGroup.Item className="text-muted">Waiting for host to add files...</ListGroup.Item>;
    }

    return files.map((file, index) => (
      <ListGroup.Item key={index} className="d-flex justify-content-between align-items-center">
        <div>
          {file.name} <span className="text-muted">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
        </div>
        <Button 
          variant="success" 
          size="sm"
          onClick={() => handleDownload(file.name)}
          disabled={!!downloadingFiles[file.name]}
        >
          {!!downloadingFiles[file.name] ? 'Downloading...' : 'Download'}
        </Button>
      </ListGroup.Item>
    ));
  };

  return (
    <div>
      <Button variant="secondary" onClick={onExit} className="mb-3">Leave Table</Button>
      <h2>You are connected to table: <strong>{tableId}</strong></h2>
      
      <Card className="mt-4">
        <Card.Header>Shared Text</Card.Header>
        <Card.Body>
          <Form.Control
            as="textarea"
            rows={4}
            value={sharedText}
            readOnly
            placeholder="Waiting for host to share text..."
          />
        </Card.Body>
      </Card>

      <Card className="mt-4">
        <Card.Header>Files Available for Download</Card.Header>
        <ListGroup variant="flush">
          {renderFileList()}
        </ListGroup>
      </Card>
    </div>
  );
};

export default GuestPage;