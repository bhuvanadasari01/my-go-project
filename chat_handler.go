package handlers

import "net/http"

// Hub interface defines the methods needed for the chat hub
// This allows the handler to work with the hub without circular imports
type Hub interface {
	Register(client interface{})
}

// ChatHandler is an HTTP handler function that handles the "/ws" endpoint
// It calls the provided handler function to upgrade the connection and manage chat
func ChatHandler(handlerFunc http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		handlerFunc(w, r)
	}
}
