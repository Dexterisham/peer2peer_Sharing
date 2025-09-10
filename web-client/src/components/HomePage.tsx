
import React, { useState } from 'react';
import { Button, Form, InputGroup, Row, Col } from 'react-bootstrap';

// Helper function to generate a random, memorable ID
const generateTableId = () => {
  const adjectives = ['blue', 'green', 'red', 'happy', 'fast', 'silent', 'witty', 'brave'];
  const nouns = ['river', 'mountain', 'ocean', 'tiger', 'eagle', 'comet', 'forest', 'star'];
  const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
  const randomNumber = Math.floor(10 + Math.random() * 90); // 2-digit number
  return `${randomAdjective}-${randomNoun}-${randomNumber}`;
};

interface HomePageProps {
  goToHostPage: (tableId: string) => void;
  goToGuestPage: (tableId: string) => void;
}

const HomePage: React.FC<HomePageProps> = ({ goToHostPage, goToGuestPage }) => {
  const [joinId, setJoinId] = useState('');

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
          <Button onClick={handleHost} variant="primary" size="lg" className="w-100">
            Host a Table
          </Button>
        </div>
        <div className="p-4 border rounded-3">
          <h2>Join an Existing Table</h2>
          <p>Enter a table code to connect and download files.</p>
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
        </div>
      </Col>
    </Row>
  );
};

export default HomePage;
