require "logger"

unless Array.method_defined?(:filter_map)
  class Array
    def filter_map
      return enum_for(:filter_map) unless block_given?

      each_with_object([]) do |item, result|
        mapped = yield item
        result << mapped if mapped
      end
    end
  end
end
