# Simple Video Call App

A simple, easy-to-host video calling application that allows users to create rooms and join with room IDs.

## Features

- 🎥 Real-time video calling using WebRTC
- 🏠 Room-based system with unique room IDs
- 👥 Multiple participants support
- 🎤 Audio/video controls (mute/unmute)
- 🖥️ Screen sharing capability
- 📱 Responsive design for mobile and desktop
- 🚀 Easy to deploy and host

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open your browser and go to:
```
http://localhost:3000
```

### For Development
```bash
npm run dev
```

## How to Use

1. **Create a Room**: 
   - Enter your name
   - Click "Create New Room" to generate a random room ID
   - Or enter a specific room ID and click "Join Room"

2. **Share Room ID**: 
   - Share the room ID with others
   - They can enter the same room ID to join your call

3. **Video Call Controls**:
   - 📹 Toggle camera on/off
   - 🎤 Toggle microphone on/off
   - 🖥️ Share your screen
   - Copy room ID to clipboard
   - Leave room

## Deployment Options

### Local Network
The app will work on your local network. Others can access it using your IP address:
```
http://YOUR_IP_ADDRESS:3000
```

### Cloud Deployment
You can deploy this to any cloud platform:

- **Heroku**: Deploy directly with Git
- **Railway**: Simple deployment with automatic HTTPS
- **DigitalOcean App Platform**: Easy container deployment
- **Netlify/Vercel**: For static hosting (need separate backend)

### Docker Deployment
```dockerfile
# Dockerfile example
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## Technical Details

- **Backend**: Node.js + Express + Socket.IO
- **Frontend**: Vanilla JavaScript + WebRTC
- **Signaling**: Socket.IO for real-time communication
- **Video/Audio**: WebRTC with STUN servers

## Browser Support

- Chrome/Chromium (recommended)
- Firefox
- Safari (iOS 11+)
- Edge

## Limitations

- Uses STUN servers only (works for most networks)
- For corporate networks, you might need TURN servers
- Maximum recommended users per room: 4-6 (depends on bandwidth)

## Security Notes

- This is a simple implementation for demo purposes
- For production use, consider adding:
  - Authentication
  - Room passwords
  - TURN servers for better connectivity
  - HTTPS (required for some WebRTC features)

## License

MIT License - feel free to use and modify!