package main

import (
	"log"

	"github.com/gorilla/websocket"
)

// readPump reads messages from the WebSocket connection and broadcasts them
// to the hub. It runs in its own goroutine for each client.
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			// Log WebSocket errors appropriately
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("WebSocket error: %v", err)
			}
			// Return to exit the goroutine and trigger unregister via defer
			return
		}

		// Send the message to the hub's broadcast channel
		c.hub.broadcast <- message
	}
}

// writePump writes messages from the send channel to the WebSocket connection.
// It runs in its own goroutine for each client.
func (c *Client) writePump() {
	defer c.conn.Close()

	for {
		// Read from the send channel
		message, ok := <-c.send
		if !ok {
			// The hub closed the channel, send close message
			c.conn.WriteMessage(websocket.CloseMessage, []byte{})
			return
		}

		// Write the message to the WebSocket
		if err := c.conn.WriteMessage(websocket.TextMessage, message); err != nil {
			// If write fails, exit the goroutine
			return
		}
	}
}
