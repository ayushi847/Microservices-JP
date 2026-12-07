# HireHeaven

**A microservices-based job portal where recruiters post jobs, jobseekers apply, and every status change triggers an automatic email through Apache Kafka.**

Built with **Next.js, TypeScript, Node.js, Express, PostgreSQL, Apache Kafka and Docker**.

---

## Highlights

- **4 independent backend services** (Auth, User, Job, Mail) plus a Next.js frontend
- **Event-driven emails with Kafka:** application updates and password resets are sent in the background, so API calls stay fast
- **Two roles with separate workflows:** Jobseeker and Recruiter
- **Recruiter tools:** up to 3 companies, job posting, activate/deactivate jobs, applicant review with resume and profile, hired/rejected decisions
- **Full account flow:** register, login, profile management, forgot password and reset password

---

## Table of Contents

- [Features](#features)
- [System Architecture](#system-architecture)
- [System Design](#system-design)
  - [Requirements](#requirements)
  - [Use Cases](#use-cases)
  - [Data Model](#data-model)
  - [Lifecycles](#lifecycles)
  - [Request Flows](#request-flows)
  - [Kafka Topology](#kafka-topology)
  - [Runtime Topology](#runtime-topology)
  - [Failure Handling](#failure-handling)
  - [Scalability Considerations](#scalability-considerations)
  - [Trade-offs](#trade-offs)
  - [Target Architecture](#target-architecture)
- [Services](#services)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Run Everything with One Command](#run-everything-with-one-command)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)

---

## Features

### Jobseeker
- Register and log in
- Create and update a profile: name, email, contact number, bio, skills and resume
- Browse jobs and apply
- Receive an email when the recruiter marks the application as hired or rejected
- Reset a forgotten password through an email link

### Recruiter
- Register and log in
- Create and update a profile
- Create up to **3 companies**
- Post jobs under a specific company
- Edit a job and switch it **active or inactive**
- View all applications for a job
- Open an applicant's profile: name, email, contact number, skills, bio and resume
- Mark an application as **hired** or **rejected**

---

## System Architecture

```mermaid
flowchart LR
    Client["Next.js Frontend"]

    subgraph Services["Backend Microservices (Node.js + Express)"]
        Auth["Auth Service"]
        User["User Service"]
        Job["Job Service"]
        Utils["Mail Service"]
    end

    Kafka[("Apache Kafka")]
    DB[("PostgreSQL")]
    SMTP["Email Provider (SMTP)"]

    Client -->|REST| Auth
    Client -->|REST| User
    Client -->|REST| Job

    Auth --> DB
    User --> DB
    Job --> DB

    Auth -->|publish| Kafka
    Job -->|publish| Kafka
    Kafka -->|consume| Utils
    Utils --> SMTP
```

The frontend talks to the services over REST. A service that needs to send an email does not call the mail service directly. It publishes an event to Kafka, and the mail service picks it up and sends the email.

---

## System Design

### Requirements

**Functional**

| # | Requirement |
|---|---|
| 1 | Users can register and log in as a Jobseeker or a Recruiter |
| 2 | Users can manage their profile (bio, skills, contact details, resume) |
| 3 | Recruiters can create up to 3 companies and post jobs under them |
| 4 | Recruiters can edit jobs and mark them active or inactive |
| 5 | Jobseekers can apply to jobs |
| 6 | Recruiters can review applicants and mark them hired or rejected |
| 7 | Jobseekers are emailed when their application status changes |
| 8 | Users can reset a forgotten password through an email link |

**Non-functional (design goals)**

| Goal | How the design supports it |
|---|---|
| **Responsiveness** | Emails are sent asynchronously, so API calls return as soon as data is saved |
| **Loose coupling** | Services communicate through Kafka events instead of direct calls for notifications |
| **Independent changes** | Each service can be developed, restarted and deployed on its own |
| **Resilience** | If the mail service is down, events wait in Kafka and are delivered later |
| **Maintainability** | One responsibility per service, TypeScript across the stack |

### Use Cases

```mermaid
flowchart LR
    JS(["Jobseeker"])
    RC(["Recruiter"])

    JS --> J1["Register / Log in"]
    JS --> J2["Update profile and resume"]
    JS --> J3["Browse and apply to jobs"]
    JS --> J4["Receive status emails"]
    JS --> J5["Reset password"]

    RC --> R1["Register / Log in"]
    RC --> R2["Create up to 3 companies"]
    RC --> R3["Post and edit jobs"]
    RC --> R4["Activate / deactivate jobs"]
    RC --> R5["Review applicants"]
    RC --> R6["Mark hired / rejected"]
```

### Data Model

Simplified entity relationship diagram.

```mermaid
erDiagram
    USER ||--o| PROFILE : has
    USER ||--o{ COMPANY : "owns (recruiter, max 3)"
    COMPANY ||--o{ JOB : posts
    JOB ||--o{ APPLICATION : receives
    USER ||--o{ APPLICATION : "submits (jobseeker)"

    USER {
        int id PK
        string email
        string role
    }
    PROFILE {
        int user_id FK
        string name
        string contact_number
        string bio
        string skills
        string resume_url
    }
    COMPANY {
        int id PK
        int recruiter_id FK
        string name
    }
    JOB {
        int id PK
        int company_id FK
        string title
        boolean is_active
    }
    APPLICATION {
        int id PK
        int job_id FK
        int applicant_id FK
        string status
    }
```

Key rules enforced by the application:
- A user has exactly one role: `jobseeker` or `recruiter`
- A recruiter can own at most **3** companies
- A job belongs to one company and can be active or inactive
- An application links one jobseeker to one job and carries a status

### Lifecycles

**Application status**

```mermaid
stateDiagram-v2
    [*] --> Applied: Jobseeker applies
    Applied --> Hired: Recruiter marks hired
    Applied --> Rejected: Recruiter marks rejected
    Hired --> [*]
    Rejected --> [*]
```

Every move out of `Applied` sends an email to the jobseeker through Kafka.

**Job status**

```mermaid
stateDiagram-v2
    [*] --> Active: Recruiter posts job
    Active --> Inactive: Recruiter deactivates
    Inactive --> Active: Recruiter reactivates
```

### Request Flows

**Login**

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as Auth Service
    participant D as PostgreSQL

    U->>F: Enter email and password
    F->>A: Login request
    A->>D: Look up user and verify credentials
    D-->>A: User record
    A-->>F: Authentication token
    F-->>U: Redirect to dashboard
```

**Apply to a job**

```mermaid
sequenceDiagram
    participant S as Jobseeker
    participant F as Frontend
    participant J as Job Service
    participant D as PostgreSQL

    S->>F: Click Apply
    F->>J: Create application
    J->>D: Save application
    D-->>J: Saved
    J-->>F: Success
    F-->>S: Show applied confirmation
```

**Application status update (hired / rejected)**

```mermaid
sequenceDiagram
    participant R as Recruiter
    participant F as Frontend
    participant J as Job Service
    participant K as Kafka
    participant M as Mail Service
    participant S as Jobseeker

    R->>F: Mark application as hired or rejected
    F->>J: Update application status
    J->>J: Save status in PostgreSQL
    J->>K: Publish mail event
    J-->>F: Respond immediately
    K->>M: Deliver event
    M->>S: Send application update email
```

**Forgot password**

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as Auth Service
    participant K as Kafka
    participant M as Mail Service

    U->>F: Click "Forgot password"
    F->>A: Request reset
    A->>K: Publish reset mail event
    A-->>F: Respond immediately
    K->>M: Deliver event
    M->>U: Send reset link by email
    U->>F: Open link and set new password
    F->>A: Submit new password
```

The API responds as soon as the data is saved. Email delivery happens in the background, so a slow or failing email provider never blocks the user.

### Kafka Topology

```mermaid
flowchart LR
    subgraph Producers
        P1["Auth Service<br/>(password reset)"]
        P2["Job Service<br/>(application update)"]
    end

    T[["Kafka topic<br/>(mail events)"]]

    subgraph Consumers
        C1["Mail Service"]
    end

    P1 -->|publish| T
    P2 -->|publish| T
    T -->|consume| C1
    C1 --> E["SMTP email provider"]
```

- **Producers** only publish an event and move on
- **Kafka** stores the events, so they are not lost if the consumer is busy or down
- **Consumer** reads events and sends the emails

### Runtime Topology

How the system runs on a development machine today.

```mermaid
flowchart TB
    Browser["Browser"]

    subgraph Machine["Developer machine"]
        FE["Next.js frontend<br/>localhost:3000"]
        S1["Auth service<br/>(Node process)"]
        S2["User service<br/>(Node process)"]
        S3["Job service<br/>(Node process)"]
        S4["Mail service<br/>(Node process)"]
        PG[("PostgreSQL")]
        subgraph Docker["Docker"]
            KF[("Kafka container")]
        end
    end

    Browser --> FE
    FE --> S1
    FE --> S2
    FE --> S3
    S1 --> PG
    S2 --> PG
    S3 --> PG
    S1 --> KF
    S3 --> KF
    KF --> S4
```

### Failure Handling

| Scenario | What happens |
|---|---|
| Mail service is down | Events stay in Kafka and are delivered when the service restarts. User requests are not affected. |
| Email provider is slow or fails | Only the background email is affected. The API call has already succeeded. |
| One backend service crashes | Other services keep working. Only that service's features are unavailable. |
| Kafka is unavailable | Core features (login, profile, jobs, applications) still work. Emails cannot be queued until Kafka is back. |

### Scalability Considerations

These are design options the architecture allows. They are not implemented yet.

- **Stateless services** can run as multiple instances behind a load balancer
- **Kafka consumer groups** let several mail workers share the email load
- **Database read replicas** and indexing can handle read-heavy job listings
- **Caching** (for example Redis) can speed up frequently viewed jobs

### Trade-offs

| Decision | Benefit | Cost |
|---|---|---|
| Microservices instead of one app | Independent changes and clear ownership | More moving parts to run and debug |
| Kafka for email | Fast APIs and no lost emails | Extra infrastructure to run |
| Asynchronous emails | Better user experience | Emails arrive slightly after the action (eventual delivery) |
| No API gateway yet | Simpler setup | Frontend must know each service address |

### Target Architecture

Planned direction for the next versions. Items marked "planned" are not built yet.

```mermaid
flowchart LR
    Client["Next.js Frontend"]
    GW["API Gateway<br/>(planned)"]

    subgraph Services["Services"]
        Auth["Auth"]
        User["User"]
        Job["Job"]
        Pay["Payment<br/>(planned)"]
        Mail["Mail"]
    end

    Kafka[("Kafka")]
    DB[("PostgreSQL")]
    Cache[("Redis cache<br/>(planned)")]

    Client --> GW
    GW --> Auth
    GW --> User
    GW --> Job
    GW --> Pay

    Auth --> DB
    User --> DB
    Job --> DB
    Job --> Cache
    Pay --> DB

    Auth --> Kafka
    Job --> Kafka
    Pay --> Kafka
    Kafka --> Mail
```

---

## Services

| Service | Responsibility |
|---|---|
| **Auth** | Registration, login, forgot password and reset password. Publishes the password reset email event. |
| **User** | Jobseeker and recruiter profiles: bio, skills, resume and contact details. |
| **Job** | Companies (max 3 per recruiter), jobs, applications and status updates. Publishes the application status email event. |
| **Mail** | Consumes events from Kafka and sends emails. |
| **Frontend** | Next.js app with separate screens for Jobseeker and Recruiter. |

---

## Project Structure

```
hireheaven/
├── frontend/              # Next.js + TypeScript
└── services/
    ├── auth/              # Auth Service
    ├── user/              # User Service
    ├── job/               # Job Service
    └── utils/             # Mail Service (Kafka consumer)
```

---

## Getting Started

### Prerequisites

- Node.js 18 or higher
- Docker Desktop
- PostgreSQL
- An email account for SMTP (for example Gmail with an app password)

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

### 2. Start Kafka

Create the container once:

```bash
docker run -d --name kafka -p 9092:9092 apache/kafka:latest
```

Next time, just start it:

```bash
docker start kafka
```

### 3. Configure environment variables

Create a `.env` file in each service folder and in the frontend.

```env
PORT=<service-port>
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/<db-name>
KAFKA_BROKER=localhost:9092
JWT_SECRET=<your-secret>

# Mail service only
SMTP_USER=<your-email>
SMTP_PASS=<your-app-password>
```

Frontend:

```env
NEXT_PUBLIC_AUTH_URL=http://localhost:<auth-port>
NEXT_PUBLIC_USER_URL=http://localhost:<user-port>
NEXT_PUBLIC_JOB_URL=http://localhost:<job-port>
```

Never commit real secrets. Keep `.env` in `.gitignore`.

### 4. Start the backend services

Open one terminal per service:

```bash
cd services/auth
npm install
npm run dev
```

Repeat for `user`, `job` and `utils`.

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000**.

### Start-up order

1. Kafka (Docker)
2. PostgreSQL
3. Backend services
4. Frontend

---

## Run Everything with One Command

Add a `package.json` in the project root:

```bash
npm init -y
npm install -D concurrently
```

Add these scripts (update folder names if yours differ):

```json
{
  "scripts": {
    "services": "concurrently -n auth,user,job,utils \"npm run dev --prefix services/auth\" \"npm run dev --prefix services/user\" \"npm run dev --prefix services/job\" \"npm run dev --prefix services/utils\"",
    "frontend": "npm run dev --prefix frontend",
    "dev": "concurrently \"npm run services\" \"npm run frontend\""
  }
}
```

Start Kafka with `docker start kafka`, then run:

```bash
npm run dev
```

---

## Known Limitations

- Runs locally. Not deployed yet.
- Payment and subscription service (Razorpay) is not implemented.
- Services start manually unless the one-command setup above is used.

---

## Future Improvements

- [ ] `docker-compose.yml` to run all services, Kafka and PostgreSQL with one command
- [ ] Razorpay-based subscription and payment service
- [ ] AI resume analyzer and career guidance
- [ ] API gateway in front of the services
- [ ] Redis caching for frequently read data
- [ ] Automated tests and CI pipeline
- [ ] Cloud deployment

---

## Author

**Ayushi Nagar** · [LinkedIn](https://www.linkedin.com/in/ayushinagar9) · [GitHub](https://github.com/ayushi847)
