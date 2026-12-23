import { Chapter } from './lesson-learn';

/**
 * Program Structure, Data Types and Operators for C++, Java and C#.
 * Each chapter teaches what the quiz of the lesson with the same title asks.
 */
type Basics = { structure: Chapter; types: Chapter; operators: Chapter };

export const CPP_BASICS: Basics = {
  structure: {
    chapterNum: 2, title: 'Program Structure', goal: 'Understand a full C++ program',
    icon: '🏗️', color: '#ffc800',
    steps: [
      { type: 'show', title: 'A complete C++ program',
        code: '#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "Hi"; // print\n  return 0;\n}',
        label: '👉 Every C++ program starts running at main()' },
      { type: 'explain', title: 'Breaking it down',
        code: '#include <iostream>\nusing namespace std;\nint main() { return 0; }',
        points: ['#include <iostream> → adds input and output',
                 'using namespace std; → write cout instead of std::cout',
                 'int main() → main returns an int, 0 means success',
                 '; → ends every statement',
                 '// → starts a single-line comment'] },
      { type: 'tap', question: '👉 Which function does every C++ program need?',
        options: [{ text: 'start()', correct: false }, { text: 'main()', correct: true }, { text: 'cout', correct: false }] },
      { type: 'mcq', question: '👉 What does this line let you do?', code: 'using namespace std;',
        options: [{ text: 'Write cout without std::', correct: true }, { text: 'Run the program faster', correct: false },
                  { text: 'Create a new function', correct: false }, { text: 'Add a comment', correct: false }] },
      { type: 'fill', title: 'Complete the return type of main', blank: '___ main() {\n  return 0;\n}', answer: 'int' },
      { type: 'rule', title: 'Remember this rule!', rule: 'Every statement ends with a semicolon ;' },
      { type: 'error_fix', question: '👉 What is wrong with this code?', brokenCode: 'int main() {\n  cout << "Hi"\n  return 0;\n}',
        options: [{ text: 'Missing ; after "Hi"', correct: true }, { text: 'main should be void', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Write a full C++ program that prints your name' }
    ]
  },
  types: {
    chapterNum: 4, title: 'Data Types', goal: 'Pick the right type for your data',
    icon: '🗂️', color: '#7B68EE',
    steps: [
      { type: 'show', title: 'The basic types',
        code: 'int    age   = 20;\ndouble price = 9.99;\nchar   grade = \'A\';\nbool   done  = true;',
        label: '👉 Each type stores a different kind of value' },
      { type: 'explain', title: 'What each type stores', code: 'int  double  float  char  bool',
        points: ['int → whole numbers, usually 4 bytes', 'float → decimals, about 7 digits',
                 'double → decimals, about 15 digits, so more precise than float',
                 "char → one character in ' '", 'bool → true or false, 1 byte'] },
      { type: 'tap', question: '👉 Which type stores true or false?',
        options: [{ text: 'int', correct: false }, { text: 'bool', correct: true }, { text: 'char', correct: false }] },
      { type: 'mcq', question: '👉 Which type is the most precise for decimals?',
        options: [{ text: 'float', correct: false }, { text: 'double', correct: true },
                  { text: 'int', correct: false }, { text: 'char', correct: false }] },
      { type: 'fill', title: 'Store a single character', blank: "___ grade = 'A';", answer: 'char' },
      { type: 'rule', title: 'Remember the sizes!', rule: 'int is usually 4 bytes, char and bool are 1 byte' },
      { type: 'error_fix', question: '👉 What is wrong with this code?', brokenCode: 'char grade = "A";',
        options: [{ text: "char needs ' ' not \" \"", correct: true }, { text: 'grade is not a valid name', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Create a double named "height" with the value 1.75' }
    ]
  },
  operators: {
    chapterNum: 6, title: 'Operators', goal: 'Calculate and compare values',
    icon: '➗', color: '#ff6b6b',
    steps: [
      { type: 'show', title: 'Calculate and compare',
        code: 'int r = 10 % 3;       // 1\nbool same = (5 == 5); // true\nint i = 1;\ni++;                  // 2',
        label: '👉 % gives the remainder of a division' },
      { type: 'explain', title: 'Common operators', code: '+  -  *  /  %   ==  !=  <  >   &&  ||  !   ++',
        points: ['% → remainder: 7 % 2 is 1', '== → checks if two values are equal',
                 '++ → adds 1 to a variable', '&& → AND: both sides must be true',
                 'A comparison gives true, which cout prints as 1'] },
      { type: 'tap', question: '👉 What is 7 % 2?',
        options: [{ text: '3', correct: false }, { text: '1', correct: true }, { text: '3.5', correct: false }] },
      { type: 'mcq', question: '👉 What is x after this code?', code: 'int x = 4;\nx++;',
        options: [{ text: '4', correct: false }, { text: '5', correct: true }, { text: '8', correct: false }, { text: 'Error', correct: false }] },
      { type: 'fill', title: 'Both conditions must be true', blank: 'if (age > 12 ___ age < 20)', answer: '&&' },
      { type: 'rule', title: 'Remember this rule!', rule: '= stores a value, == compares two values' },
      { type: 'error_fix', question: '👉 This should check if x is 5. What is wrong?', brokenCode: 'if (x = 5)\n  cout << "Five";',
        options: [{ text: 'Use == to compare', correct: true }, { text: 'Missing semicolon after if', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Write a condition that is true when n is even (use %)' }
    ]
  }
};

export const JAVA_BASICS: Basics = {
  structure: {
    chapterNum: 2, title: 'Program Structure', goal: 'Understand a full Java program',
    icon: '🏗️', color: '#ffc800',
    steps: [
      { type: 'show', title: 'A complete Java program',
        code: '// File: Main.java\nimport java.util.Scanner;\n\npublic class Main {\n  public static void main(String[] args) {\n    System.out.println("Hi");\n  }\n}',
        label: '👉 Java code lives inside a class' },
      { type: 'explain', title: 'Breaking it down', code: 'public static void main(String[] args)',
        points: ['main → the method where the program starts',
                 'String[] args → text passed to the program when it starts',
                 'import → uses a class from another package',
                 'package → a group of related classes',
                 'public class Main → must be saved as Main.java'] },
      { type: 'tap', question: '👉 Which method starts a Java program?',
        options: [{ text: 'run', correct: false }, { text: 'main', correct: true }, { text: 'println', correct: false }] },
      { type: 'mcq', question: '👉 What must this file be called?', code: 'public class Game { }',
        options: [{ text: 'Main.java', correct: false }, { text: 'Game.java', correct: true },
                  { text: 'game.txt', correct: false }, { text: 'Any name works', correct: false }] },
      { type: 'fill', title: 'Use a class from another package', blank: '___ java.util.Scanner;', answer: 'import' },
      { type: 'rule', title: 'Remember this rule!', rule: 'The file name must match the public class name' },
      { type: 'error_fix', question: '👉 Why does this program not start?', brokenCode: 'public class Main {\n  public void main(String[] args) { }\n}',
        options: [{ text: 'main must be static', correct: true }, { text: 'main must return int', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Write a class named Hello with a main method that prints "Hello"' }
    ]
  },
  types: {
    chapterNum: 4, title: 'Data Types', goal: 'Pick the right type for your data',
    icon: '🗂️', color: '#7B68EE',
    steps: [
      { type: 'show', title: 'The basic types',
        code: 'int     age   = 20;\ndouble  price = 9.99;\nfloat   temp  = 36.6f;\nchar    grade = \'A\';\nboolean done  = true;',
        label: '👉 These simple types are called primitive types' },
      { type: 'explain', title: 'What each type stores', code: 'int  long  float  double  char  boolean',
        points: ['int → whole numbers, 4 bytes', 'long → very large whole numbers, 8 bytes (64 bits)',
                 'double → decimals with double precision', 'float → smaller decimals, written with f: 3.5f',
                 'boolean → true or false', 'String is a class, not a primitive type'] },
      { type: 'tap', question: '👉 Which one is NOT a primitive type?',
        options: [{ text: 'int', correct: false }, { text: 'String', correct: true }, { text: 'boolean', correct: false }] },
      { type: 'mcq', question: '👉 How big is a long?',
        options: [{ text: '4 bytes', correct: false }, { text: '8 bytes', correct: true },
                  { text: '2 bytes', correct: false }, { text: '1 byte', correct: false }] },
      { type: 'fill', title: 'Store true or false', blank: '___ isOpen = true;', answer: 'boolean' },
      { type: 'rule', title: 'Remember this rule!', rule: 'A float value needs an f at the end: 3.5f' },
      { type: 'error_fix', question: '👉 What is wrong with this code?', brokenCode: 'float temp = 36.6;',
        options: [{ text: 'Missing f after 36.6', correct: true }, { text: 'float cannot store decimals', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Create a double named "height" with the value 1.75' }
    ]
  },
  operators: {
    chapterNum: 6, title: 'Operators', goal: 'Calculate and compare values',
    icon: '➗', color: '#ff6b6b',
    steps: [
      { type: 'show', title: 'Calculate and compare',
        code: 'int r = 10 % 3;          // 1\nboolean same = (5 == 5); // true\nint i = 1;\ni++;                     // 2\ni += 3;                  // 5',
        label: '👉 % gives the remainder of a division' },
      { type: 'explain', title: 'Common operators', code: '+  -  *  /  %   ==  !=  <  >   &&  ||  !   ++  +=',
        points: ['% → remainder: 7 % 2 is 1', '== → checks if two numbers are equal',
                 'i++ → adds 1 to i', 'x += 3 → adds 3 to x and stores the result',
                 '&& → AND, both must be true', '|| → OR, one true side is enough'] },
      { type: 'tap', question: '👉 What is 7 % 2?',
        options: [{ text: '3', correct: false }, { text: '1', correct: true }, { text: '3.5', correct: false }] },
      { type: 'mcq', question: '👉 What is x after this code?', code: 'int x = 4;\nx += 3;',
        options: [{ text: '3', correct: false }, { text: '7', correct: true }, { text: '43', correct: false }, { text: 'Error', correct: false }] },
      { type: 'fill', title: 'One true condition is enough', blank: 'if (isWeekend ___ isHoliday)', answer: '||' },
      { type: 'rule', title: 'Remember this rule!', rule: '= stores a value, == compares two values' },
      { type: 'error_fix', question: '👉 This should check if x is 5. What is wrong?', brokenCode: 'if (x = 5) { }',
        options: [{ text: 'Use == to compare', correct: true }, { text: 'Missing semicolon after if', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Write a condition that is true when n is even (use %)' }
    ]
  }
};

export const CSHARP_BASICS: Basics = {
  structure: {
    chapterNum: 2, title: 'Program Structure', goal: 'Understand a full C# program',
    icon: '🏗️', color: '#ffc800',
    steps: [
      { type: 'show', title: 'A complete C# program',
        code: 'using System;\n\nnamespace MyApp {\n  class Program {\n    static void Main(string[] args) {\n      Console.WriteLine("Hi");\n    }\n  }\n}',
        label: '👉 C# code is organized inside classes' },
      { type: 'explain', title: 'Breaking it down', code: 'static void Main(string[] args)',
        points: ['Main → the method where the program starts (capital M)',
                 'using System; → imports a namespace', 'namespace MyApp → names a group of classes',
                 'class Program → your methods go inside a class'] },
      { type: 'tap', question: '👉 Which method starts a C# program?',
        options: [{ text: 'main', correct: false }, { text: 'Main', correct: true }, { text: 'Start', correct: false }] },
      { type: 'mcq', question: '👉 What does this line do?', code: 'using System;',
        options: [{ text: 'Imports a namespace', correct: true }, { text: 'Creates a class', correct: false },
                  { text: 'Starts the program', correct: false }, { text: 'Prints text', correct: false }] },
      { type: 'fill', title: 'Name a group of classes', blank: '___ MyApp {\n  class Program { }\n}', answer: 'namespace' },
      { type: 'rule', title: 'Remember this rule!', rule: 'C# is case-sensitive: Main is not the same as main' },
      { type: 'error_fix', question: '👉 Why does this program not start?', brokenCode: 'class Program {\n  static void main(string[] args) { }\n}',
        options: [{ text: 'main must be written Main', correct: true }, { text: 'main cannot be static', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Write a class named Hello with a Main method that prints "Hello"' }
    ]
  },
  types: {
    chapterNum: 4, title: 'Data Types', goal: 'Pick the right type for your data',
    icon: '🗂️', color: '#7B68EE',
    steps: [
      { type: 'show', title: 'The basic types',
        code: 'int    age   = 20;\ndouble price = 9.99;\nfloat  temp  = 36.6f;\nchar   grade = \'A\';\nstring name  = "Sam";\nbool   done  = true;',
        label: '👉 Each type stores a different kind of value' },
      { type: 'explain', title: 'What each type stores', code: 'int  long  float  double  char  string  bool',
        points: ['int → whole numbers, 4 bytes', 'long → very large whole numbers, 8 bytes',
                 'float → decimals, written with f: 3.5f', "char → one Unicode character in ' '",
                 'string → text in " " (Java calls it String)', 'bool → true or false'] },
      { type: 'tap', question: '👉 Which type stores text?',
        options: [{ text: 'char', correct: false }, { text: 'string', correct: true }, { text: 'bool', correct: false }] },
      { type: 'mcq', question: '👉 How big is a long?',
        options: [{ text: '4 bytes', correct: false }, { text: '8 bytes', correct: true },
                  { text: '2 bytes', correct: false }, { text: '1 byte', correct: false }] },
      { type: 'fill', title: 'Store true or false', blank: '___ isOpen = true;', answer: 'bool', accept: ['var'] },
      { type: 'rule', title: 'Remember this rule!', rule: 'A float value needs an f at the end: 3.5f' },
      { type: 'error_fix', question: '👉 What is wrong with this code?', brokenCode: 'float temp = 36.6;',
        options: [{ text: 'Missing f after 36.6', correct: true }, { text: 'float cannot store decimals', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Create a string named "city" with the value "Delhi"' }
    ]
  },
  operators: {
    chapterNum: 6, title: 'Operators', goal: 'Calculate and compare values',
    icon: '➗', color: '#ff6b6b',
    steps: [
      { type: 'show', title: 'Calculate and compare',
        code: 'int r = 10 % 3;       // 1\nbool same = (5 == 5); // true\nbool open = !false;   // true\nint x = 4;\nx += 3;               // 7',
        label: '👉 % gives the remainder of a division' },
      { type: 'explain', title: 'Common operators', code: '+  -  *  /  %   ==  !=   &&  ||  !   +=  ??',
        points: ['% → remainder: 7 % 2 is 1', '== → checks if two values are equal',
                 '! → turns true into false and false into true',
                 'x += 3 → adds 3 to x and stores the result',
                 'name ?? "Guest" → uses "Guest" when name is null'] },
      { type: 'tap', question: '👉 What is 7 % 2?',
        options: [{ text: '3', correct: false }, { text: '1', correct: true }, { text: '3.5', correct: false }] },
      { type: 'mcq', question: '👉 What is shown?', code: 'string name = null;\nstring shown = name ?? "Guest";',
        options: [{ text: 'null', correct: false }, { text: 'Guest', correct: true }, { text: 'name', correct: false }, { text: 'Error', correct: false }] },
      { type: 'fill', title: 'Make this true when isBusy is false', blank: 'bool free = ___isBusy;', answer: '!' },
      { type: 'rule', title: 'Remember this rule!', rule: '= stores a value, == compares two values' },
      { type: 'error_fix', question: '👉 This should check if x is 5. What is wrong?', brokenCode: 'if (x = 5) { }',
        options: [{ text: 'Use == to compare', correct: true }, { text: 'Missing semicolon after if', correct: false },
                  { text: 'Nothing is wrong', correct: false }] },
      { type: 'final', title: 'Final Challenge', task: 'Write a condition that is true when n is even (use %)' }
    ]
  }
};
