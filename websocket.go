package main

import (
	"log"
	"net/http"

	"github.com/gorilla/websocket"
)

// Upgrader defines parameters for upgrading an HTTP connection to WebSocket
var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins for development
	},
}

// handleWebSocket upgrades an HTTP connection to WebSocket and manages the client
func handleWebSocket(hub *Hub, w http.ResponseWriter, r *http.Request) {
	// Upgrade the HTTP connection to WebSocket
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade error: %v", err)
		return
	}

	// Create a new client instance
	client := &Client{
		hub:  hub,
		conn: conn,
		send: make(chan []byte, 256),
	}

	// Register the client with the hub
	hub.register <- client

	// Start goroutines for reading and writing messages
	go client.readPump()
	go client.writePump()
}
