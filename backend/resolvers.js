const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

const SUB_TOPIC = 'SUBSTITUTION_EVENT';
const LOG_FILE = path.join(__dirname, 'substitutions.json');

// Ensure log file exists
if (!fs.existsSync(LOG_FILE)) fs.writeFileSync(LOG_FILE, JSON.stringify([]));

// Simple logging helper
function logSub(sub) {
  try {
    const raw = fs.readFileSync(LOG_FILE, 'utf8') || '[]';
    const arr = JSON.parse(raw);
    arr.push(sub);
    fs.writeFileSync(LOG_FILE, JSON.stringify(arr, null, 2));
  } catch (e) {
    console.error('Failed to log substitution:', e);
  }
}

/**
 * SimplePubSub
 * - Uses EventEmitter internally
 * - publish(topic, payload)
 * - asyncIterator(topic) returns an AsyncIterator compatible with graphql-js subscriptions
 */
class SimplePubSub {
  constructor() {
    this.ee = new EventEmitter();
  }

  publish(topic, payload) {
    this.ee.emit(topic, payload);
  }

  asyncIterator(topic) {
    const ee = this.ee;
    const pullQueue = [];
    const pushQueue = [];
    let listening = true;

    const pushValue = (event) => {
      if (pullQueue.length !== 0) {
        const resolver = pullQueue.shift();
        resolver({ value: event, done: false });
      } else {
        pushQueue.push(event);
      }
    };

    const listener = (payload) => {
      pushValue(payload);
    };

    ee.on(topic, listener);

    return {
      next() {
        return new Promise((resolve) => {
          if (pushQueue.length !== 0) {
            const value = pushQueue.shift();
            resolve({ value, done: false });
            return;
          }

          pullQueue.push(resolve);
        });
      },
      return() {
        listening = false;
        ee.removeListener(topic, listener);
        while (pullQueue.length !== 0) {
          const resolver = pullQueue.shift();
          resolver({ value: undefined, done: true });
        }
        return Promise.resolve({ value: undefined, done: true });
      },
      throw(error) {
        listening = false;
        ee.removeListener(topic, listener);
        return Promise.reject(error);
      },
      [Symbol.asyncIterator]() {
        return this;
      },
    };
  }
}

// Create one pubsub instance
const pubsub = new SimplePubSub();

// Resolvers
const resolvers = {
  Query: {
    recentSubs: () => {
      try {
        const raw = fs.readFileSync(LOG_FILE, 'utf8') || '[]';
        const arr = JSON.parse(raw);
        return arr.slice(-50).reverse();
      } catch (e) {
        console.error('Failed reading log', e);
        return [];
      }
    },
  },

  Mutation: {
    sendSub: (_, { outName, outNumber, inName, inNumber }) => {
      const sub = {
        id: Date.now().toString(),
        outName,
        outNumber,
        inName,
        inNumber,
        time: new Date().toISOString(),
      };

      // log
      logSub(sub);

      // publish on the simple pubsub
      pubsub.publish(SUB_TOPIC, { subEvent: sub });

      return sub;
    },
  },

  Subscription: {
    subEvent: {
      // graphql expects an AsyncIterator for subscribe()
      subscribe: () => pubsub.asyncIterator(SUB_TOPIC),
    },
  },
};

module.exports = { resolvers, pubsub };
