







import { Kafka, Producer, Admin } from "kafkajs";
import dotenv from "dotenv";

dotenv.config();

let producer: Producer;
let admin: Admin;

export const connectKafka = async () => {
    try {
        console.log("🔄 Connecting to Kafka...");

        const kafka = new Kafka({
            clientId: "mail-service",
            brokers: [process.env.Kafka_Broker || "localhost:9092"],
        });

        // Admin connection
        admin = kafka.admin();
        await admin.connect();

        console.log("✅ Kafka Admin connected");

        // Check existing topics
        const topics = await admin.listTopics();

        console.log("📋 Existing Kafka topics:", topics);

        if (!topics.includes("send-mail")) {
            console.log("🔄 Creating send-mail topic...");

            await admin.createTopics({
                topics: [
                    {
                        topic: "send-mail",
                        numPartitions: 1,
                        replicationFactor: 1,
                    },
                ],
            });

            console.log("✅ Topic 'send-mail' created");
        } else {
            console.log("✅ Topic 'send-mail' already exists");
        }

        await admin.disconnect();
        console.log("✅ Admin disconnected");

        // Producer connection
        producer = kafka.producer();

        await producer.connect();

        console.log("✅ Kafka Producer connected successfully");

    } catch (error) {
        console.error("❌ Failed to connect to Kafka:", error);
    }
};


export const publishToTopic = async (
    topic: string,
    message: any
) => {

    console.log("📤 Publishing Kafka message...");
    console.log("📌 Topic:", topic);
    console.log("📦 Message:", message);

    if (!producer) {
        console.error("❌ Kafka producer is not initialized");
        return;
    }

    try {
        const result = await producer.send({
            topic: topic,
            messages: [
                {
                    value: JSON.stringify(message),
                },
            ],
        });

        console.log("✅ Kafka message published successfully!");
        console.log("📨 Kafka response:", result);

    } catch (error) {
        console.error("❌ Failed to publish message to Kafka:", error);
    }
};


export const disconnectKafka = async () => {
    if (producer) {
        await producer.disconnect();
        console.log("🔌 Kafka Producer disconnected");
    }
};


