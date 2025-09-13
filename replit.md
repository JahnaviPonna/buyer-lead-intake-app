# Overview

A buyer lead intake application built for real estate businesses to capture, manage, and track potential property buyers. The application provides a comprehensive CRM system with features for lead creation, status tracking, search/filtering, CSV import/export, and audit history. Built as a full-stack web application with a React frontend and Express backend, designed to streamline real estate lead management workflows.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with protected routes for authentication
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS styling
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Authentication**: Context-based auth provider with session management

## Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Authentication**: Passport.js with local strategy using session-based authentication
- **Session Storage**: PostgreSQL-backed session store using connect-pg-simple
- **API Design**: RESTful API with rate limiting and error handling middleware
- **File Structure**: Modular architecture separating routes, storage, and authentication logic

## Database Design
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema**: Comprehensive buyer lead model with enums for standardized data
- **Audit Trail**: Buyer history table tracking all changes with JSON diff storage
- **Migrations**: Drizzle Kit for database schema migrations and version control
- **Connection**: Neon serverless PostgreSQL with connection pooling

## Data Model Structure
- **Buyers Table**: Core lead information including contact details, property preferences, budget ranges, and status tracking
- **Users Table**: Authentication and user management with password hashing
- **Buyer History Table**: Audit trail for tracking all changes to buyer records
- **Enums**: Standardized values for cities, property types, BHK configurations, status, timeline, and source

## Security & Validation
- **Input Validation**: Zod schemas for both client and server-side validation
- **Password Security**: Scrypt-based password hashing with salt
- **Rate Limiting**: Request throttling to prevent abuse
- **Session Security**: Secure session configuration with proper cookie settings
- **SQL Injection Protection**: Parameterized queries through Drizzle ORM

## Development & Build Process
- **Development**: Hot module replacement with Vite development server
- **Build**: Separate builds for client (Vite) and server (esbuild)
- **Type Safety**: Shared schema definitions between client and server
- **Path Aliases**: Configured imports for clean code organization

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with WebSocket support
- **Connection Pooling**: @neondatabase/serverless for efficient database connections

## UI & Styling
- **Radix UI**: Accessible component primitives for complex UI components
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library for consistent iconography
- **Shadcn/ui**: Pre-built component library built on Radix UI

## Authentication & Session Management
- **Passport.js**: Authentication middleware with local strategy
- **Express Session**: Session management with PostgreSQL store
- **Connect PG Simple**: PostgreSQL session store adapter

## Data & API Management
- **TanStack Query**: Server state management with caching and synchronization
- **Drizzle ORM**: Type-safe database operations and query building
- **Zod**: Runtime type validation and schema definition

## Development Tools
- **Vite**: Frontend build tool with HMR and optimized bundling
- **ESBuild**: Fast JavaScript bundler for server-side builds
- **TypeScript**: Type safety across the entire application stack
- **Wouter**: Lightweight client-side routing

## File Processing
- **CSV Import/Export**: Native JavaScript parsing for bulk lead operations
- **Date Formatting**: date-fns for consistent date handling and formatting