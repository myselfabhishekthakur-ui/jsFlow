import type { Example } from '@/types';

export const examples: Example[] = [
  {
    id: 'variables',
    title: 'Variables & Data Types',
    category: 'Basics',
    description: 'Learn how let, const, and var work with different data types.',
    code: `// Variables & Data Types
let name = "Alice";
const age = 25;
let isStudent = true;
let score = 95.5;

console.log(name);
console.log(age);
console.log(isStudent);
console.log(score);`,
  },
  {
    id: 'for-loop',
    title: 'For Loop (Sum 1 to 5)',
    category: 'Loops',
    description: 'Classic for loop that sums numbers 1 through 5.',
    code: `// For Loop - Sum 1 to 5
let sum = 0;

for (let i = 1; i <= 5; i++) {
  sum += i;
}

console.log(sum);`,
  },
  {
    id: 'while-loop',
    title: 'While Loop',
    category: 'Loops',
    description: 'A while loop counting down from 5.',
    code: `// While Loop - Countdown
let count = 5;

while (count > 0) {
  console.log(count);
  count--;
}

console.log("Liftoff!");`,
  },
  {
    id: 'functions',
    title: 'Functions',
    category: 'Functions',
    description: 'Declare and call functions with parameters.',
    code: `// Functions
function add(a, b) {
  return a + b;
}

function greet(name) {
  return "Hello, " + name + "!";
}

let result = add(5, 7);
console.log(result);

let message = greet("Alice");
console.log(message);`,
  },
  {
    id: 'arrays',
    title: 'Arrays & Methods',
    category: 'Arrays',
    description: 'Create arrays and use push, pop, and other methods.',
    code: `// Arrays & Methods
let fruits = ["apple", "banana", "cherry"];

fruits.push("mango");
console.log(fruits);

let removed = fruits.pop();
console.log(removed);
console.log(fruits);

let first = fruits.shift();
console.log(first);
console.log(fruits);`,
  },
  {
    id: 'objects',
    title: 'Objects',
    category: 'Objects',
    description: 'Create and manipulate JavaScript objects.',
    code: `// Objects
let user = {
  name: "John",
  age: 20,
  city: "New York"
};

console.log(user.name);
console.log(user.age);

user.age = 21;
console.log(user.age);`,
  },
  {
    id: 'array-map-filter',
    title: 'Array Map & Filter',
    category: 'Arrays',
    description: 'Transform and filter arrays using map and filter.',
    code: `// Array Map & Filter
let numbers = [1, 2, 3, 4, 5, 6];

let doubled = numbers.map(function(n) {
  return n * 2;
});

console.log(doubled);

let evens = numbers.filter(function(n) {
  return n % 2 === 0;
});

console.log(evens);`,
  },
  {
    id: 'recursion',
    title: 'Recursion (Factorial)',
    category: 'Functions',
    description: 'Calculate factorial using recursive function calls.',
    code: `// Recursion - Factorial
function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}

let result = factorial(5);
console.log(result);`,
  },
  {
    id: 'for-of',
    title: 'For...of Loop',
    category: 'Loops',
    description: 'Iterate over array elements with for...of.',
    code: `// For...of Loop
let colors = ["red", "green", "blue"];

for (let color of colors) {
  console.log(color);
}`,
  },
  {
    id: 'nested-loops',
    title: 'Nested Loops (Multiplication Table)',
    category: 'Loops',
    description: 'Nested for loops to build a multiplication table.',
    code: `// Nested Loops - Multiplication Table
for (let i = 1; i <= 3; i++) {
  for (let j = 1; j <= 3; j++) {
    let product = i * j;
    console.log(i + " x " + j + " = " + product);
  }
}`,
  },
  {
    id: 'if-else',
    title: 'If / Else Statements',
    category: 'Basics',
    description: 'Conditional logic with if/else.',
    code: `// If / Else
let score = 85;

if (score >= 90) {
  console.log("Grade: A");
} else if (score >= 80) {
  console.log("Grade: B");
} else if (score >= 70) {
  console.log("Grade: C");
} else {
  console.log("Grade: F");
}`,
  },
  {
    id: 'array-reduce',
    title: 'Array Reduce',
    category: 'Arrays',
    description: 'Use reduce to sum an array.',
    code: `// Array Reduce
let numbers = [10, 20, 30, 40, 50];

let total = numbers.reduce(function(acc, curr) {
  return acc + curr;
}, 0);

console.log(total);

let max = numbers.reduce(function(a, b) {
  return a > b ? a : b;
});

console.log(max);`,
  },
];

export const exampleCategories = [...new Set(examples.map(e => e.category))];
