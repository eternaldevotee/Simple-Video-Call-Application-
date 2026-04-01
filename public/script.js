class VideoCallApp {
    constructor() {
        this.socket = io();
        this.localStream = null;
        this.peers = new Map();
        this.roomId = null;
        this.userId = null;
        this.isVideoEnabled = true;
        this.isAudioEnabled = true;

        this.initializeElements();
        this.attachEventListeners();
        this.setupSocketListeners();
    }

    initializeElements() {
        // Room setup elements
        this.roomSetup = document.getElementById('room-setup');
        this.videoCall = document.getElementById('video-call');
        this.roomIdInput = document.getElementById('room-id');
        this.userNameInput = document.getElementById('user-name');
        this.joinBtn = document.getElementById('join-btn');
        this.createBtn = document.getElementById('create-btn');

        // Video call elements
        this.localVideo = document.getElementById('local-video');
        this.remoteVideos = document.getElementById('remote-videos');
        this.currentRoomSpan = document.getElementById('current-room');
        this.roomIdDisplay = document.getElementById('room-id-display');
        this.copyRoomIdBtn = document.getElementById('copy-room-id');
        this.leaveRoomBtn = document.getElementById('leave-room');

        // Control elements
        this.toggleVideoBtn = document.getElementById('toggle-video');
        this.toggleAudioBtn = document.getElementById('toggle-audio');
        this.shareScreenBtn = document.getElementById('share-screen');

        // Status element
        this.statusDiv = document.getElementById('status');
    }

    attachEventListeners() {
        this.joinBtn.addEventListener('click', () => this.joinRoom());
        this.createBtn.addEventListener('click', () => this.createRoom());
        this.leaveRoomBtn.addEventListener('click', () => this.leaveRoom());
        this.copyRoomIdBtn.addEventListener('click', () => this.copyRoomId());

        this.toggleVideoBtn.addEventListener('click', () => this.toggleVideo());
        this.toggleAudioBtn.addEventListener('click', () => this.toggleAudio());
        this.shareScreenBtn.addEventListener('click', () => this.shareScreen());

        // Enter key support
        this.userNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
        this.roomIdInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
    }

    setupSocketListeners() {
        this.socket.on('user-connected', (userId) => {
            this.showStatus(`User ${userId} joined the room`, 'info');
            this.createPeerConnection(userId, true);
        });

        this.socket.on('existing-users', (users) => {
            users.forEach(userId => {
                this.createPeerConnection(userId, false);
            });
        });

        this.socket.on('user-disconnected', (userId) => {
            this.showStatus(`User ${userId} left the room`, 'info');
            this.removePeer(userId);
        });

        this.socket.on('offer', async (offer, userId) => {
            const peer = this.peers.get(userId);
            if (peer) {
                await peer.setRemoteDescription(offer);
                const answer = await peer.createAnswer();
                await peer.setLocalDescription(answer);
                this.socket.emit('answer', answer, this.roomId, userId);
            }
        });

        this.socket.on('answer', async (answer, userId) => {
            const peer = this.peers.get(userId);
            if (peer) {
                await peer.setRemoteDescription(answer);
            }
        });

        this.socket.on('ice-candidate', async (candidate, userId) => {
            const peer = this.peers.get(userId);
            if (peer) {
                await peer.addIceCandidate(candidate);
            }
        });
    }

    generateRoomId() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    async createRoom() {
        if (!this.userNameInput.value.trim()) {
            this.showStatus('Please enter your name', 'error');
            return;
        }

        const newRoomId = this.generateRoomId();
        this.roomIdInput.value = newRoomId;
        await this.joinRoom();
    }

    async joinRoom() {
        const roomId = this.roomIdInput.value.trim() || this.generateRoomId();
        const userName = this.userNameInput.value.trim();

        if (!userName) {
            this.showStatus('Please enter your name', 'error');
            return;
        }

        try {
            await this.initializeMedia();
            
            this.roomId = roomId;
            this.userId = userName;

            this.socket.emit('join-room', roomId, userName);

            this.roomSetup.classList.add('hidden');
            this.videoCall.classList.remove('hidden');
            
            this.currentRoomSpan.textContent = roomId;
            this.roomIdDisplay.textContent = roomId;

            this.showStatus(`Joined room: ${roomId}`, 'success');
        } catch (error) {
            this.showStatus('Failed to access camera/microphone', 'error');
            console.error('Media access error:', error);
        }
    }

    async initializeMedia() {
        try {
            this.localStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });
            this.localVideo.srcObject = this.localStream;
        } catch (error) {
            throw new Error('Unable to access camera and microphone');
        }
    }

    async createPeerConnection(userId, shouldCreateOffer) {
        const peer = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        });

        this.peers.set(userId, peer);

        // Add local stream to peer connection
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                peer.addTrack(track, this.localStream);
            });
        }

        // Handle remote stream
        peer.ontrack = (event) => {
            this.addRemoteVideo(userId, event.streams[0]);
        };

        // Handle ICE candidates
        peer.onicecandidate = (event) => {
            if (event.candidate) {
                this.socket.emit('ice-candidate', event.candidate, this.roomId);
            }
        };

        // Create and send offer if needed
        if (shouldCreateOffer) {
            const offer = await peer.createOffer();
            await peer.setLocalDescription(offer);
            this.socket.emit('offer', offer, this.roomId, userId);
        }
    }

    addRemoteVideo(userId, stream) {
        // Remove existing video for this user
        this.removeRemoteVideo(userId);

        const videoWrapper = document.createElement('div');
        videoWrapper.className = 'video-wrapper';
        videoWrapper.id = `video-${userId}`;

        const video = document.createElement('video');
        video.srcObject = stream;
        video.autoplay = true;
        video.playsInline = true;

        const label = document.createElement('div');
        label.className = 'video-label';
        label.textContent = userId;

        videoWrapper.appendChild(video);
        videoWrapper.appendChild(label);
        this.remoteVideos.appendChild(videoWrapper);
    }

    removeRemoteVideo(userId) {
        const existingVideo = document.getElementById(`video-${userId}`);
        if (existingVideo) {
            existingVideo.remove();
        }
    }

    removePeer(userId) {
        const peer = this.peers.get(userId);
        if (peer) {
            peer.close();
            this.peers.delete(userId);
        }
        this.removeRemoteVideo(userId);
    }

    toggleVideo() {
        if (this.localStream) {
            const videoTrack = this.localStream.getVideoTracks()[0];
            if (videoTrack) {
                this.isVideoEnabled = !this.isVideoEnabled;
                videoTrack.enabled = this.isVideoEnabled;
                this.toggleVideoBtn.classList.toggle('disabled', !this.isVideoEnabled);
                this.toggleVideoBtn.textContent = this.isVideoEnabled ? '📹' : '📹❌';
            }
        }
    }

    toggleAudio() {
        if (this.localStream) {
            const audioTrack = this.localStream.getAudioTracks()[0];
            if (audioTrack) {
                this.isAudioEnabled = !this.isAudioEnabled;
                audioTrack.enabled = this.isAudioEnabled;
                this.toggleAudioBtn.classList.toggle('disabled', !this.isAudioEnabled);
                this.toggleAudioBtn.textContent = this.isAudioEnabled ? '🎤' : '🎤❌';
            }
        }
    }

    async shareScreen() {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: true
            });

            // Replace video track in all peer connections
            const videoTrack = screenStream.getVideoTracks()[0];
            this.peers.forEach(peer => {
                const sender = peer.getSenders().find(s => 
                    s.track && s.track.kind === 'video'
                );
                if (sender) {
                    sender.replaceTrack(videoTrack);
                }
            });

            // Update local video
            this.localVideo.srcObject = screenStream;

            // Handle screen share end
            videoTrack.onended = () => {
                this.stopScreenShare();
            };

            this.shareScreenBtn.textContent = '🖥️🛑';
            this.showStatus('Screen sharing started', 'info');
        } catch (error) {
            this.showStatus('Screen sharing failed', 'error');
            console.error('Screen share error:', error);
        }
    }

    async stopScreenShare() {
        try {
            // Get camera stream back
            const cameraStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });

            // Replace video track in all peer connections
            const videoTrack = cameraStream.getVideoTracks()[0];
            this.peers.forEach(peer => {
                const sender = peer.getSenders().find(s => 
                    s.track && s.track.kind === 'video'
                );
                if (sender) {
                    sender.replaceTrack(videoTrack);
                }
            });

            // Update local video
            this.localVideo.srcObject = cameraStream;
            this.localStream = cameraStream;

            this.shareScreenBtn.textContent = '🖥️';
            this.showStatus('Screen sharing stopped', 'info');
        } catch (error) {
            console.error('Error stopping screen share:', error);
        }
    }

    async copyRoomId() {
        try {
            await navigator.clipboard.writeText(this.roomId);
            this.showStatus('Room ID copied to clipboard!', 'success');
        } catch (error) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = this.roomId;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showStatus('Room ID copied to clipboard!', 'success');
        }
    }

    leaveRoom() {
        // Clean up media
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }

        // Clean up peer connections
        this.peers.forEach(peer => peer.close());
        this.peers.clear();

        // Clear remote videos
        this.remoteVideos.innerHTML = '';

        // Reset UI
        this.videoCall.classList.add('hidden');
        this.roomSetup.classList.remove('hidden');
        this.roomIdInput.value = '';
        this.userNameInput.value = '';

        // Reset button states
        this.toggleVideoBtn.classList.remove('disabled');
        this.toggleVideoBtn.textContent = '📹';
        this.toggleAudioBtn.classList.remove('disabled');
        this.toggleAudioBtn.textContent = '🎤';
        this.shareScreenBtn.textContent = '🖥️';

        this.showStatus('Left the room', 'info');

        // Disconnect from socket room
        this.socket.disconnect();
        this.socket.connect();
    }

    showStatus(message, type = 'info') {
        this.statusDiv.textContent = message;
        this.statusDiv.className = `status ${type} show`;

        setTimeout(() => {
            this.statusDiv.classList.remove('show');
        }, 3000);
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new VideoCallApp();
});