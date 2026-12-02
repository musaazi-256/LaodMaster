import { metrics } from "./mobileDesign";
import React from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { money, stageLabels, terminal } from "../../contracts/src";
import type { RootStack } from "./navigation";
import { useDemo, useAction } from "./state";
import {
  Badge,
  Body,
  Button,
  C,
  Card,
  ErrorBox,
  Hero,
  Icon,
  Label,
  Row,
  Screen,
  Section,
  Title,
  s,
} from "./ui";
import { MapCanvas, TruckArt, TruckFrontArt } from "./MapCanvas";
import { CustomerHome } from "./CustomerHome";
import { RouteSummary } from "./components";
import { useCountdown } from "./Delivery";
export function Home() {
  const { role } = useDemo();
  return role === "customer" ? <CustomerHome /> : <DriverHome />;
}
function Greeting() {
  const { data } = useDemo();
  const nav = useNavigation<NativeStackNavigationProp<RootStack>>();
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Label>Driver</Label>
        <Text accessibilityRole="header" style={s.h1}>
          Hello, {data?.profile.name.split(" ")[0] || "there"}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="View updates"
        onPress={() => nav.navigate("Notifications")}
        style={{
          width: metrics.touch,
          height: metrics.touch,
          borderRadius: 22,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="notifications-outline" color={C.green} />
      </Pressable>
    </Row>
  );
}
function DriverHome() {
  const { data, error, refresh, client } = useDemo();
  const nav = useNavigation<NativeStackNavigationProp<RootStack>>();
  const action = useAction();
  const profile = data?.profile;
  const active = data?.orders.find((o) => !terminal(o));
  const offer = data?.offers[0];
  const left = useCountdown(offer?.offer?.expiresAt, data?.serverTime);
  const completed = data?.orders.filter((o) => o.stage === "delivered") || [];
  const earnings = completed.reduce((n, o) => n + o.financial.earning, 0);
  return (
    <Screen>
      <Greeting />
      <ErrorBox message={error} onRetry={() => void refresh()} />
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <View style={s.iconCircle}>
            <Icon name="power-outline" color={C.green} />
          </View>
          <View style={{ gap: 5, flex: 1 }}>
            <Title small>
              {profile?.online ? "You’re online" : "You’re offline"}
            </Title>
            <Body muted>
              {profile?.online
                ? "Suitable requests will appear here."
                : "Go online when you’re ready to drive."}
            </Body>
          </View>
          <Switch
            accessibilityLabel="Available for new orders"
            value={!!profile?.online}
            disabled={action.busy || !profile}
            trackColor={{ false: "#CED7CE", true: C.green }}
            thumbColor="white"
            onValueChange={(online) =>
              void action.run(() => client.request("/availability", { online }))
            }
          />
        </Row>
        <ErrorBox message={action.error} />
      </Card>
      {profile && !profile.verified && (
        <Card style={{ backgroundColor: "#FFF6E5" }}>
          <Title small>Finish account verification</Title>
          <Body>
            Verified documents and vehicle details are required to receive
            orders.
          </Body>
          <Button
            title="View verification"
            onPress={() => nav.navigate("Verification")}
          />
        </Card>
      )}
      {active ? (
        <Card>
          <Badge>YOUR CURRENT DELIVERY</Badge>
          <Title small>{stageLabels[active.stage]}</Title>
          <RouteSummary order={active} compact />
          <Button
            title="Continue delivery"
            icon="arrow-forward"
            onPress={() => nav.navigate("Order", { id: active.id })}
          />
        </Card>
      ) : offer ? (
        <Hero
          eyebrow="New cargo request"
          title={money(offer.financial.earning)}
        >
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 14,
              padding: 16,
              gap: 14,
            }}
          >
            <Label>Estimated earnings</Label>
            <RouteSummary order={offer} compact />
            {left !== null && (
              <Badge tone={left <= 10 ? "red" : "amber"}>
                {`Respond in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
              </Badge>
            )}
            <Row style={{ justifyContent: "space-between" }}>
              <Label>Agreed fare</Label>
              <Title small>{money(offer.quote.total)}</Title>
            </Row>
            <Button
              title="Review request"
              onPress={() => nav.navigate("Offer", { id: offer.id })}
            />
          </View>
        </Hero>
      ) : profile?.online ? (
        <Card>
          <Row>
            <TruckFrontArt size={48} />
            <View style={{ flex: 1, gap: 4 }}>
              <Title small>Listening for orders</Title>
              <Body muted>No suitable requests right now.</Body>
            </View>
          </Row>
        </Card>
      ) : null}
      <MapCanvas order={active} height={220} />
      <Section title="Delivery summary" />
      <Row style={{ alignItems: "stretch" }}>
        <Card style={{ flex: 1, gap: 6 }}>
          <Label>Completed</Label>
          <Text style={s.h2}>{completed.length}</Text>
        </Card>
        <Card style={{ flex: 1, gap: 6, backgroundColor: C.mint }}>
          <Label>Earned</Label>
          <Text style={[s.h2, { color: C.green }]}>
            {profile?.preferences?.hideAmounts ? "UGX ••••••" : money(earnings)}
          </Text>
        </Card>
      </Row>
      <Card>
        <Row>
          <View style={s.iconCircle}>
            <Icon name="key-outline" color={C.green} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>Driver pairing number</Label>
            <Text selectable style={s.h2}>
              {profile?.pairCode || "Loading…"}
            </Text>
          </View>
        </Row>
        <Text style={s.small}>
          Share this number with a customer who wants to request you directly.
        </Text>
      </Card>
      <Card>
        <Row>
          <View style={{ flex: 1, gap: 6 }}>
            <Label>Registered truck</Label>
            <Title small>{profile?.vehicle || "Loading vehicle…"}</Title>
            <Text style={s.small}>
              {profile?.plate} ·{" "}
              {data?.trucks.find((t) => t.id === profile?.truckId)?.capacity}
            </Text>
          </View>
          <TruckArt size={82} />
        </Row>
      </Card>
    </Screen>
  );
}
