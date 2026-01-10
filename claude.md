# Little Papers - Multiplayer Guessing Game

## Overview

Little Papers is a real-time multiplayer guessing game built with Next.js, where players are divided into teams and take turns guessing character names within a time limit. The game is controlled by an admin device while all players can view the game state on their own devices through real-time synchronization.

## Architecture

### Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite (via @libsql/client)
- **Real-time Communication**: Server-Sent Events (SSE)
- **ID Generation**: nanoid

### Project Structure

```
littlepapers/
├── app/
│   ├── admin/
│   │   └── create/
│   │       └── page.tsx          # Game creation page (admin setup)
│   ├── join/
│   │   └── [joinCode]/
│   │       └── page.tsx          # Player join page
│   ├── lobby/
│   │   └── [gameId]/
│   │       └── page.tsx          # Lobby/character submission page
│   ├── game/
│   │   └── [gameId]/
│   │       └── page.tsx          # Main gameplay page
│   ├── results/
│   │   └── [gameId]/
│   │       └── page.tsx          # Final results page
│   ├── api/
│   │   └── games/
│   │       ├── create/
│   │       │   └── route.ts      # Create game endpoint
│   │       ├── join/
│   │       │   └── route.ts      # Join game endpoint
│   │       └── [gameId]/
│   │           ├── route.ts      # Get game state endpoint
│   │           ├── events/
│   │           │   └── route.ts  # SSE endpoint
│   │           ├── characters/
│   │           │   └── route.ts  # Submit characters endpoint
│   │           └── actions/
│   │               └── route.ts  # Game actions endpoint
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                  # Home page
├── lib/
│   ├── db.ts                     # Database client and initialization
│   ├── types.ts                  # TypeScript type definitions
│   ├── game-helpers.ts           # Game logic and database operations
│   └── event-emitter.ts          # SSE event management
├── .env.local
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── postcss.config.js
```

## Database Schema

### Tables

#### `games`
- `id` (TEXT, PRIMARY KEY): Unique game identifier
- `join_code` (TEXT, UNIQUE): 6-character join code
- `characters_per_player` (INTEGER): Number of characters each player must submit
- `turn_duration` (INTEGER): Turn duration in seconds
- `status` (TEXT): Current game status
- `current_turn_index` (INTEGER): Index of current turn
- `current_round` (INTEGER): Current round number
- `created_at` (INTEGER): Timestamp
- `started_at` (INTEGER): Game start timestamp
- `admin_player_id` (TEXT): ID of admin player

#### `players`
- `id` (TEXT, PRIMARY KEY): Unique player identifier
- `game_id` (TEXT, FOREIGN KEY): Associated game
- `display_name` (TEXT): Player's display name
- `is_admin` (INTEGER/BOOLEAN): Admin status
- `team_number` (INTEGER): Team assignment (1 or 2)
- `turn_order` (INTEGER): Order in turn sequence
- `characters_submitted` (INTEGER): Number of characters submitted
- `joined_at` (INTEGER): Join timestamp

#### `characters`
- `id` (TEXT, PRIMARY KEY): Unique character identifier
- `game_id` (TEXT, FOREIGN KEY): Associated game
- `player_id` (TEXT, FOREIGN KEY): Submitting player
- `character_text` (TEXT): The character name/description
- `is_played` (INTEGER/BOOLEAN): Whether character has been played
- `guessed_by_player_id` (TEXT): Player who guessed it
- `guessed_by_team` (INTEGER): Team that guessed it
- `guessed_at_turn` (INTEGER): Turn when guessed
- `round_played` (INTEGER): Round when played
- `created_at` (INTEGER): Creation timestamp

#### `turn_history`
- `id` (TEXT, PRIMARY KEY): Unique turn identifier
- `game_id` (TEXT, FOREIGN KEY): Associated game
- `round_number` (INTEGER): Round number
- `turn_index` (INTEGER): Turn index
- `player_id` (TEXT, FOREIGN KEY): Player taking turn
- `team_number` (INTEGER): Player's team
- `points_earned` (INTEGER): Points earned this turn
- `started_at` (INTEGER): Turn start timestamp
- `completed_at` (INTEGER): Turn completion timestamp

#### `team_scores`
- `id` (TEXT, PRIMARY KEY): Unique score identifier
- `game_id` (TEXT, FOREIGN KEY): Associated game
- `team_number` (INTEGER): Team number (1 or 2)
- `total_score` (INTEGER): Total team score

## Game Flow

### 1. Game Setup
- Admin creates game with configuration:
  - Characters per player (3, 5, 7, or 10)
  - Turn duration (30, 60, 90, or 120 seconds)
  - Admin display name
- System generates unique 6-character join code
- Admin is automatically added as first player

### 2. Player Joining
- Players join using the join code
- Enter their display name
- Redirected to lobby

### 3. Lobby & Character Submission
- All players can see:
  - Join code
  - Game settings
  - List of joined players
  - Character submission progress
- Each player submits required number of characters
- Real-time updates when players join or submit characters
- Admin sees "Start Game" button when all characters are submitted

### 4. Team Assignment
- When admin starts game:
  - Players are randomly shuffled
  - Divided into two roughly equal teams
  - Turn order created (alternating between teams)
  - Team scores initialized to 0
- All players redirected to game screen

### 5. Gameplay
- **Admin controls the game flow** (only admin device has interactive buttons)
- Other players watch on their devices with synchronized view

**Turn Sequence:**
1. **Read Character**: Admin taps "Read Character" button
   - Random unplayed character is displayed
2. **Start**: Admin taps "Start" button
   - Countdown timer begins
3. **Playing**:
   - Current character displayed
   - Admin taps anywhere on screen when character is guessed
   - Point awarded to current team
   - Character marked as guessed
   - Next random character immediately displayed
   - Continues until timer reaches zero
4. **Turn Complete**:
   - Display shows:
     - Points earned this turn
     - List of guessed characters
   - Admin taps "Next Turn" button
5. **Next Turn**:
   - Moves to next player in turn order (alternates teams)
   - Returns to step 1

### 6. Round Completion
- Round ends when all characters have been played
- Players redirected to results page
- Displays:
  - Winning team
  - Final scores
  - All guessed characters organized by team

## Game States

```typescript
type GameStatus =
  | "waiting_for_players"     // Initial state, accepting players
  | "ready_to_start"          // All characters submitted
  | "in_progress"             // Game started, between turns
  | "turn_in_progress"        // Active turn with timer running
  | "turn_completed"          // Turn ended, showing results
  | "round_completed"         // All characters played
  | "game_completed";         // Game finished
```

## Real-time Synchronization

### Server-Sent Events (SSE)

The application uses SSE for one-way real-time updates from server to clients.

**Endpoint**: `GET /api/games/[gameId]/events`

**Events Emitted**:
- `initial`: Full game state on connection
- `player_joined`: When a new player joins
- `characters_updated`: When characters are submitted
- `all_characters_submitted`: When all players have submitted
- `game_started`: When admin starts the game
- `turn_started`: When a turn begins
- `character_guessed`: When a character is guessed
- `turn_ended`: When a turn completes

**Implementation**:
- Event emitter system in `lib/event-emitter.ts`
- Clients subscribe via EventSource API
- Heartbeat every 30 seconds to keep connection alive
- Automatic reconnection on disconnect

## API Endpoints

### POST `/api/games/create`
Create a new game
- **Body**: `{ adminName, charactersPerPlayer, turnDuration }`
- **Returns**: `{ game, playerId }`

### POST `/api/games/join`
Join an existing game
- **Body**: `{ joinCode, displayName }`
- **Returns**: `{ game, player }`

### GET `/api/games/[gameId]`
Get current game state
- **Returns**: Complete game state with players, characters, scores

### GET `/api/games/[gameId]/events`
SSE endpoint for real-time updates
- **Returns**: Server-sent event stream

### POST `/api/games/[gameId]/characters`
Submit characters for a player
- **Body**: `{ playerId, characters: string[] }`
- **Returns**: `{ success: true }`

### POST `/api/games/[gameId]/actions`
Perform game actions
- **Body**: `{ action, data }`
- **Actions**:
  - `start_game`: Begin the game
  - `start_turn`: Start turn timer
  - `guess_character`: Mark character as guessed
  - `end_turn`: End current turn
  - `next_turn`: Move to next player
  - `get_random_character`: Get random unplayed character

## Key Features

### Admin-Controlled Gameplay
- Only admin device has interactive controls during gameplay
- All other devices show synchronized view
- Admin controls turn flow with large, touch-friendly buttons

### Random Character Distribution
- Characters pulled randomly from complete pool
- Ensures unpredictability
- No player knows when their characters will appear

### Team Balancing
- Automatic random team assignment
- Roughly equal team sizes
- Turn order alternates between teams

### Mobile-First Design
- Large touch targets for easy tapping
- Gradient backgrounds
- Responsive layouts
- Works on any screen size

### Real-time Updates
- Instant synchronization across all devices
- Players see join notifications
- Game state updates propagate immediately
- No manual refresh needed

## State Management

### Client-Side State
- React useState for local UI state
- localStorage for player ID persistence
- SSE for real-time server state sync

### Server-Side State
- SQLite database for persistence
- In-memory event emitter for real-time events
- Stateless API routes

## Error Handling

- Invalid join codes show error messages
- Game state validation before actions
- Graceful handling of disconnections
- Automatic SSE reconnection

## Performance Considerations

- SQLite for lightweight persistence
- Efficient database queries with indexes
- SSE more lightweight than WebSockets for one-way updates
- Minimal client-side JavaScript

## Security Considerations

- Join codes provide basic access control
- No authentication required (casual party game)
- Input validation on all API endpoints
- SQL injection prevention via parameterized queries

## Future Enhancements (Not Implemented)

- Multiple rounds with character reset
- Player-submitted character validation
- Game history and statistics
- Custom team names
- Configurable team sizes
- Password-protected games
- Game replay
- Player kick/remove functionality
- Pause/resume functionality

## Development Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run development server:
   ```bash
   npm run dev
   ```

3. Open http://localhost:3000

4. Database will be created automatically as `local.db`

## Production Deployment

For production deployment:

1. Set `DATABASE_URL` environment variable for Turso or remote SQLite
2. Build the application:
   ```bash
   npm run build
   ```
3. Start production server:
   ```bash
   npm start
   ```

## Testing the Game

1. Create a game as admin
2. Note the join code
3. Open multiple browser windows/devices
4. Join with different player names
5. Submit characters from each player
6. Start game as admin
7. Play through turns on admin device
8. Watch synchronized updates on all devices

## Known Limitations

- Only admin device controls gameplay
- Single round gameplay only
- No pause/resume functionality
- No player removal once joined
- No character editing after submission
- Local database (SQLite) - not suitable for high-traffic production without migration to Turso or similar

## License

This project is open source and available for educational purposes.
