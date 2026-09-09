# CartePro

CartePro is a web application for managing professional cards.

The project contains:

- `front/`: the React frontend.
- `back/`: the Express API.
- PostgreSQL: the database, running with Docker.

## Requirements

- Node.js 20 or newer
- npm
- Docker and Docker Compose

## Installation

Install the dependencies:

```bash
cd back && npm install
cd ../front && npm install
```

Create and configure the backend environment file:

```bash
cp back/.env.example back/.env
```

## Run the project

Start the database:

```bash
docker compose up -d db
```

Apply the database migrations:

```bash
cd back
npm run db:migrate
```

Start the backend in one terminal:

```bash
cd back
npm run dev
```

Start the frontend in another terminal:

```bash
cd front
npm run dev
```

The frontend is available at `http://localhost:5173`.

The Swagger API documentation is available at `http://localhost:5173/api-docs/` and can be used to test all API routes.

## Application spaces

### Administrator space

The administrator space includes a dashboard displaying national transaction statistics, a section for validating partners, and one for validating employee affiliations with companies. It also provides an account management area where administrators can view all partner, company, and employee accounts and suspend them when necessary. Finally, administrators can manage employer contributions.

### Employee space

The employee space includes a dashboard displaying the available balance and recent transactions. Employees can access a page with a QR code to present to a partner, view their transaction history, and browse the available partners.

### Partner space

The partner space includes a page for processing employee payments, where partners can enter the payment amount and fill in the employee code or scan their QR code. It also provides access to received transactions, a dashboard displaying statistics about received payments, an account management page, and a catalogue of registered partners.

## Useful commands

Create an administrator:

```bash
cd back
npm run create-admin
```

Add the default partners:

```bash
cd back
npm run seed:partners
```

Run the backend tests:

```bash
cd back
npm test
```

Stop the database:

```bash
docker compose down
```

Stop the database and delete its data:

```bash
docker compose down -v
```

## Contributors

| Contributor       | Role      |
| ----------------- | --------- |
| Arthur PIERRON    | Front-end |
| Naëlle GUERIN     | Front-end |
| Antoine ROUSSELLE | Back-end  |
| Nathan CHEYNET    | Back-end  |
