Setup instructions
Use node version 22.
install packages on both front end and backed.
Npm start to start the servers first backend then frontend.

How GraphQL works in your project
GraphQL is used primarily for real-time data delivery via Subscriptions. The useSubscription hook in EmbedIframe.jsx listens for a subEvent stream, pushing new substitution data from the server instantly to the client. This bypasses traditional polling for immediate updates.

How you connected data to the Lottie animation
The EmbedIframe.jsx component retrieves the current substitution event from its state (updated by GraphQL). This current event object is passed as a prop (event={current}) to the LottieCaption component, which then maps the player names/numbers into the Lottie animation's internal text layers.

Any challenges and how you handled them
The main challenge was ensuring the preview iframe was correctly scaled on the operator dashboard. This was solved by using a native <iframe> tag with fixed width, height, and transform: scale() applied via inline style to bypass Material UI's rendering conflicts.