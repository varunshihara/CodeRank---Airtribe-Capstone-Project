import { LanguageOption } from '@/types';

export const LANGUAGES: LanguageOption[] = [
  {
    value: 'python',
    label: 'Python',
    defaultCode: `# Python 3.11
print("Hello, CodeRank!")

# Try some computation
numbers = [1, 2, 3, 4, 5]
squared = [x**2 for x in numbers]
print(f"Squared: {squared}")
`,
  },
  {
    value: 'javascript',
    label: 'JavaScript',
    defaultCode: `// Node.js 20
console.log("Hello, CodeRank!");

// Try some computation
const numbers = [1, 2, 3, 4, 5];
const squared = numbers.map(x => x ** 2);
console.log("Squared:", squared);
`,
  },
  {
    value: 'java',
    label: 'Java',
    defaultCode: `// Java 17
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, CodeRank!");
        
        // Try some computation
        int[] numbers = {1, 2, 3, 4, 5};
        System.out.print("Squared: ");
        for (int n : numbers) {
            System.out.print(n * n + " ");
        }
        System.out.println();
    }
}
`,
  },
  {
    value: 'cpp',
    label: 'C++',
    defaultCode: `// C++ (GCC 13)
#include <iostream>
#include <vector>

int main() {
    std::cout << "Hello, CodeRank!" << std::endl;
    
    // Try some computation
    std::vector<int> numbers = {1, 2, 3, 4, 5};
    std::cout << "Squared: ";
    for (int n : numbers) {
        std::cout << n * n << " ";
    }
    std::cout << std::endl;
    
    return 0;
}
`,
  },
];
