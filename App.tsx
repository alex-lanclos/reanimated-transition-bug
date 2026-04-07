import { useState } from 'react'
import { Button, FlatList, StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'

const DATA = Array.from({ length: 20 }, (_, i) => ({ id: String(i), label: `Item ${i}` }))

/**
 * Reproduction for reanimated 4.3.0 regression:
 * Dynamically toggling CSS transition styles on Animated.View causes views to disappear.
 *
 * Steps to reproduce:
 * 1. Run on Android with reanimated 4.3.0
 * 2. Scroll the list — items are visible
 * 3. Tap the button to toggle transitions ON, then OFF
 * 4. Items disappear and don't recover
 *
 * Works correctly on reanimated 4.2.1.
 */
export default function App() {
  const [transitionsActive, setTransitionsActive] = useState(false)

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reanimated CSS Transition Bug</Text>
      <Text style={styles.subtitle}>
        Toggle transitions ON → OFF and watch items disappear
      </Text>
      <Button
        title={`Toggle transitions (${transitionsActive ? 'ON' : 'OFF'})`}
        onPress={() => setTransitionsActive((prev) => !prev)}
      />
      <FlatList
        data={DATA}
        keyExtractor={(item) => item.id}
        CellRendererComponent={({ children, style, ...props }) => (
          <Animated.View
            {...props}
            style={[
              style,
              {
                transitionProperty: transitionsActive ? ['top', 'opacity'] : undefined,
                transitionDuration: transitionsActive ? ['500ms', '500ms'] : undefined,
              },
            ]}
          >
            {children}
          </Animated.View>
        )}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text>{item.label}</Text>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 12,
  },
  item: {
    padding: 16,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
})
